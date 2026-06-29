/**
 * Order / escrow state machine. Pure: takes a state + event (+ context) and
 * returns the next state plus the money-ledger effects to persist. Illegal
 * transitions throw `InvalidTransitionError` - the service layer never has to
 * re-derive what's allowed.
 *
 * Status flow:
 *   PENDING_REQUIREMENTS ──submit──▶ IN_PROGRESS ──deliver──▶ DELIVERED
 *        │                               ▲   │                    │
 *        │                       deliver │   │ (revisions left)   ├─accept──▶ COMPLETED (RELEASED)
 *        │                               └───┴─ REVISION_REQUESTED◀┘
 *   ─cancel─▶ CANCELLED (REFUNDED)     any active ─dispute─▶ DISPUTED ─resolve─▶ COMPLETED|CANCELLED
 *
 * Payment flow: UNPAID ─pay─▶ ESCROW_HELD ─accept/release─▶ RELEASED | ─refund─▶ REFUNDED
 */
import { OrderStatus, PaymentStatus, LedgerKind } from '@prisma/client';
import { splitCommission } from '../money';

export type OrderEventType =
  | 'PAY'
  | 'SUBMIT_REQUIREMENTS'
  | 'DELIVER'
  | 'REQUEST_REVISION'
  | 'ACCEPT'
  | 'CANCEL'
  | 'DISPUTE'
  | 'RESOLVE_DISPUTE';

export type Actor = 'BUYER' | 'SELLER' | 'ADMIN' | 'SYSTEM';

export type OrderEvent =
  | { type: 'PAY' }
  | { type: 'SUBMIT_REQUIREMENTS' }
  | { type: 'DELIVER' }
  | { type: 'REQUEST_REVISION' }
  | { type: 'ACCEPT' }
  | { type: 'CANCEL'; by: Actor }
  | { type: 'DISPUTE'; by: Actor }
  | { type: 'RESOLVE_DISPUTE'; resolution: 'RELEASE' | 'REFUND' };

export interface OrderState {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  revisionCount: number;
  maxRevisions: number;
}

export interface OrderContext {
  amountCents: number;
  commissionBps: number;
  buyerId: string;
  sellerId: string;
  currency?: string;
}

export interface LedgerEffect {
  kind: LedgerKind;
  amountCents: number;
  /** Beneficiary user id, or null for the platform. */
  userId: string | null;
  memo: string;
}

export interface TransitionResult {
  state: OrderState;
  ledger: LedgerEffect[];
}

export class InvalidTransitionError extends Error {
  constructor(
    public readonly from: OrderState,
    public readonly event: OrderEventType,
    detail?: string,
  ) {
    super(
      `Illegal transition '${event}' from status=${from.status} payment=${from.paymentStatus}` +
        (detail ? ` (${detail})` : ''),
    );
    this.name = 'InvalidTransitionError';
  }
}

const CANCELLABLE: OrderStatus[] = [
  OrderStatus.PENDING_REQUIREMENTS,
  OrderStatus.IN_PROGRESS,
  OrderStatus.REVISION_REQUESTED,
];

const DISPUTABLE: OrderStatus[] = [
  OrderStatus.IN_PROGRESS,
  OrderStatus.DELIVERED,
  OrderStatus.REVISION_REQUESTED,
];

export function initialOrderState(maxRevisions: number): OrderState {
  return {
    status: OrderStatus.PENDING_REQUIREMENTS,
    paymentStatus: PaymentStatus.UNPAID,
    revisionCount: 0,
    maxRevisions,
  };
}

function releaseLedger(ctx: OrderContext): LedgerEffect[] {
  const split = splitCommission(ctx.amountCents, ctx.commissionBps);
  return [
    {
      kind: LedgerKind.ESCROW_RELEASE,
      amountCents: split.netCents,
      userId: ctx.sellerId,
      memo: 'Escrow released to seller',
    },
    {
      kind: LedgerKind.COMMISSION,
      amountCents: split.commissionCents,
      userId: null,
      memo: `Platform commission (${(ctx.commissionBps / 100).toFixed(2)}%)`,
    },
  ];
}

function refundLedger(ctx: OrderContext): LedgerEffect[] {
  return [
    {
      kind: LedgerKind.REFUND,
      amountCents: ctx.amountCents,
      userId: ctx.buyerId,
      memo: 'Escrow refunded to buyer',
    },
  ];
}

export function applyOrderEvent(
  state: OrderState,
  event: OrderEvent,
  ctx: OrderContext,
): TransitionResult {
  switch (event.type) {
    case 'PAY': {
      if (state.paymentStatus !== PaymentStatus.UNPAID) {
        throw new InvalidTransitionError(state, 'PAY', 'payment already initiated');
      }
      return {
        state: { ...state, paymentStatus: PaymentStatus.ESCROW_HELD },
        ledger: [
          {
            kind: LedgerKind.ESCROW_HOLD,
            amountCents: ctx.amountCents,
            userId: null,
            memo: 'Funds held in escrow',
          },
        ],
      };
    }

    case 'SUBMIT_REQUIREMENTS': {
      if (state.status !== OrderStatus.PENDING_REQUIREMENTS) {
        throw new InvalidTransitionError(state, 'SUBMIT_REQUIREMENTS');
      }
      if (state.paymentStatus !== PaymentStatus.ESCROW_HELD) {
        throw new InvalidTransitionError(state, 'SUBMIT_REQUIREMENTS', 'escrow not funded');
      }
      return { state: { ...state, status: OrderStatus.IN_PROGRESS }, ledger: [] };
    }

    case 'DELIVER': {
      if (
        state.status !== OrderStatus.IN_PROGRESS &&
        state.status !== OrderStatus.REVISION_REQUESTED
      ) {
        throw new InvalidTransitionError(state, 'DELIVER');
      }
      return { state: { ...state, status: OrderStatus.DELIVERED }, ledger: [] };
    }

    case 'REQUEST_REVISION': {
      if (state.status !== OrderStatus.DELIVERED) {
        throw new InvalidTransitionError(state, 'REQUEST_REVISION');
      }
      if (state.revisionCount >= state.maxRevisions) {
        throw new InvalidTransitionError(state, 'REQUEST_REVISION', 'no revisions remaining');
      }
      return {
        state: {
          ...state,
          status: OrderStatus.REVISION_REQUESTED,
          revisionCount: state.revisionCount + 1,
        },
        ledger: [],
      };
    }

    case 'ACCEPT': {
      if (state.status !== OrderStatus.DELIVERED) {
        throw new InvalidTransitionError(state, 'ACCEPT', 'order not delivered');
      }
      if (state.paymentStatus !== PaymentStatus.ESCROW_HELD) {
        throw new InvalidTransitionError(state, 'ACCEPT', 'escrow not held');
      }
      return {
        state: {
          ...state,
          status: OrderStatus.COMPLETED,
          paymentStatus: PaymentStatus.RELEASED,
        },
        ledger: releaseLedger(ctx),
      };
    }

    case 'CANCEL': {
      if (!CANCELLABLE.includes(state.status)) {
        throw new InvalidTransitionError(state, 'CANCEL');
      }
      const refunding = state.paymentStatus === PaymentStatus.ESCROW_HELD;
      return {
        state: {
          ...state,
          status: OrderStatus.CANCELLED,
          paymentStatus: refunding ? PaymentStatus.REFUNDED : state.paymentStatus,
        },
        ledger: refunding ? refundLedger(ctx) : [],
      };
    }

    case 'DISPUTE': {
      if (!DISPUTABLE.includes(state.status)) {
        throw new InvalidTransitionError(state, 'DISPUTE');
      }
      return { state: { ...state, status: OrderStatus.DISPUTED }, ledger: [] };
    }

    case 'RESOLVE_DISPUTE': {
      if (state.status !== OrderStatus.DISPUTED) {
        throw new InvalidTransitionError(state, 'RESOLVE_DISPUTE');
      }
      if (event.resolution === 'RELEASE') {
        return {
          state: {
            ...state,
            status: OrderStatus.COMPLETED,
            paymentStatus: PaymentStatus.RELEASED,
          },
          ledger: releaseLedger(ctx),
        };
      }
      return {
        state: {
          ...state,
          status: OrderStatus.CANCELLED,
          paymentStatus: PaymentStatus.REFUNDED,
        },
        ledger: refundLedger(ctx),
      };
    }

    default: {
      const _exhaustive: never = event;
      throw new Error(`Unhandled order event: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

/** Convenience: can this event be applied without throwing? */
export function canApply(state: OrderState, event: OrderEvent, ctx: OrderContext): boolean {
  try {
    applyOrderEvent(state, event, ctx);
    return true;
  } catch {
    return false;
  }
}
