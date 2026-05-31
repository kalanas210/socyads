import { describe, it, expect } from 'vitest';
import { OrderStatus, PaymentStatus, LedgerKind } from '@prisma/client';
import {
  applyOrderEvent,
  initialOrderState,
  InvalidTransitionError,
  canApply,
  type OrderContext,
  type OrderEvent,
  type OrderState,
} from './order-state-machine';

const ctx: OrderContext = {
  amountCents: 10_000,
  commissionBps: 1500,
  buyerId: 'buyer-1',
  sellerId: 'seller-1',
  currency: 'USD',
};

function drive(state: OrderState, events: OrderEvent[]): OrderState {
  return events.reduce((s, e) => applyOrderEvent(s, e, ctx).state, state);
}

describe('happy path', () => {
  it('pay → requirements → deliver → accept releases escrow with commission', () => {
    let s = initialOrderState(2);
    expect(s.status).toBe(OrderStatus.PENDING_REQUIREMENTS);
    expect(s.paymentStatus).toBe(PaymentStatus.UNPAID);

    const pay = applyOrderEvent(s, { type: 'PAY' }, ctx);
    expect(pay.state.paymentStatus).toBe(PaymentStatus.ESCROW_HELD);
    expect(pay.ledger).toEqual([
      expect.objectContaining({ kind: LedgerKind.ESCROW_HOLD, amountCents: 10_000, userId: null }),
    ]);
    s = pay.state;

    s = applyOrderEvent(s, { type: 'SUBMIT_REQUIREMENTS' }, ctx).state;
    expect(s.status).toBe(OrderStatus.IN_PROGRESS);

    s = applyOrderEvent(s, { type: 'DELIVER' }, ctx).state;
    expect(s.status).toBe(OrderStatus.DELIVERED);

    const accept = applyOrderEvent(s, { type: 'ACCEPT' }, ctx);
    expect(accept.state.status).toBe(OrderStatus.COMPLETED);
    expect(accept.state.paymentStatus).toBe(PaymentStatus.RELEASED);

    const release = accept.ledger.find((l) => l.kind === LedgerKind.ESCROW_RELEASE);
    const commission = accept.ledger.find((l) => l.kind === LedgerKind.COMMISSION);
    expect(release?.amountCents).toBe(8500);
    expect(release?.userId).toBe('seller-1');
    expect(commission?.amountCents).toBe(1500);
    expect(commission?.userId).toBeNull();
    // money conservation
    expect((release?.amountCents ?? 0) + (commission?.amountCents ?? 0)).toBe(ctx.amountCents);
  });
});

describe('revision path', () => {
  it('allows revisions up to maxRevisions then re-delivery and accept', () => {
    let s = drive(initialOrderState(1), [
      { type: 'PAY' },
      { type: 'SUBMIT_REQUIREMENTS' },
      { type: 'DELIVER' },
    ]);
    s = applyOrderEvent(s, { type: 'REQUEST_REVISION' }, ctx).state;
    expect(s.status).toBe(OrderStatus.REVISION_REQUESTED);
    expect(s.revisionCount).toBe(1);

    // re-deliver from REVISION_REQUESTED
    s = applyOrderEvent(s, { type: 'DELIVER' }, ctx).state;
    expect(s.status).toBe(OrderStatus.DELIVERED);

    s = applyOrderEvent(s, { type: 'ACCEPT' }, ctx).state;
    expect(s.status).toBe(OrderStatus.COMPLETED);
  });

  it('rejects revision beyond the limit', () => {
    const s = drive(initialOrderState(0), [
      { type: 'PAY' },
      { type: 'SUBMIT_REQUIREMENTS' },
      { type: 'DELIVER' },
    ]);
    expect(() => applyOrderEvent(s, { type: 'REQUEST_REVISION' }, ctx)).toThrow(
      /no revisions remaining/,
    );
  });
});

describe('cancel / refund', () => {
  it('cancel after payment refunds the buyer', () => {
    const s = drive(initialOrderState(2), [{ type: 'PAY' }, { type: 'SUBMIT_REQUIREMENTS' }]);
    const res = applyOrderEvent(s, { type: 'CANCEL', by: 'BUYER' }, ctx);
    expect(res.state.status).toBe(OrderStatus.CANCELLED);
    expect(res.state.paymentStatus).toBe(PaymentStatus.REFUNDED);
    expect(res.ledger).toEqual([
      expect.objectContaining({ kind: LedgerKind.REFUND, amountCents: 10_000, userId: 'buyer-1' }),
    ]);
  });

  it('cancel before payment produces no ledger entries', () => {
    const s = initialOrderState(2);
    const res = applyOrderEvent(s, { type: 'CANCEL', by: 'ADMIN' }, ctx);
    expect(res.state.status).toBe(OrderStatus.CANCELLED);
    expect(res.ledger).toHaveLength(0);
  });
});

describe('dispute resolution', () => {
  it('resolves to release', () => {
    const s = drive(initialOrderState(2), [
      { type: 'PAY' },
      { type: 'SUBMIT_REQUIREMENTS' },
      { type: 'DELIVER' },
      { type: 'DISPUTE', by: 'BUYER' },
    ]);
    expect(s.status).toBe(OrderStatus.DISPUTED);
    const res = applyOrderEvent(s, { type: 'RESOLVE_DISPUTE', resolution: 'RELEASE' }, ctx);
    expect(res.state.status).toBe(OrderStatus.COMPLETED);
    expect(res.state.paymentStatus).toBe(PaymentStatus.RELEASED);
    expect(res.ledger.map((l) => l.kind)).toContain(LedgerKind.ESCROW_RELEASE);
  });

  it('resolves to refund', () => {
    const s = drive(initialOrderState(2), [
      { type: 'PAY' },
      { type: 'SUBMIT_REQUIREMENTS' },
      { type: 'DISPUTE', by: 'BUYER' },
    ]);
    const res = applyOrderEvent(s, { type: 'RESOLVE_DISPUTE', resolution: 'REFUND' }, ctx);
    expect(res.state.status).toBe(OrderStatus.CANCELLED);
    expect(res.state.paymentStatus).toBe(PaymentStatus.REFUNDED);
    expect(res.ledger[0]?.kind).toBe(LedgerKind.REFUND);
  });
});

describe('illegal transitions', () => {
  it('cannot pay twice', () => {
    const s = applyOrderEvent(initialOrderState(2), { type: 'PAY' }, ctx).state;
    expect(() => applyOrderEvent(s, { type: 'PAY' }, ctx)).toThrow(InvalidTransitionError);
  });

  it('cannot submit requirements before paying', () => {
    expect(() => applyOrderEvent(initialOrderState(2), { type: 'SUBMIT_REQUIREMENTS' }, ctx)).toThrow(
      /escrow not funded/,
    );
  });

  it('cannot accept before delivery', () => {
    const s = drive(initialOrderState(2), [{ type: 'PAY' }, { type: 'SUBMIT_REQUIREMENTS' }]);
    expect(() => applyOrderEvent(s, { type: 'ACCEPT' }, ctx)).toThrow(/not delivered/);
  });

  it('cannot deliver before requirements', () => {
    const s = applyOrderEvent(initialOrderState(2), { type: 'PAY' }, ctx).state;
    expect(() => applyOrderEvent(s, { type: 'DELIVER' }, ctx)).toThrow(InvalidTransitionError);
  });

  it('terminal states reject further events', () => {
    const completed = drive(initialOrderState(2), [
      { type: 'PAY' },
      { type: 'SUBMIT_REQUIREMENTS' },
      { type: 'DELIVER' },
      { type: 'ACCEPT' },
    ]);
    expect(() => applyOrderEvent(completed, { type: 'CANCEL', by: 'ADMIN' }, ctx)).toThrow();
    expect(() => applyOrderEvent(completed, { type: 'DISPUTE', by: 'BUYER' }, ctx)).toThrow();
    expect(canApply(completed, { type: 'DELIVER' }, ctx)).toBe(false);
  });
});
