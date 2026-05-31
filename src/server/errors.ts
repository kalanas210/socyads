export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'BAD_REQUEST'
  | 'INTERNAL'
  | 'PAYMENT_ERROR'
  | 'INSUFFICIENT_POINTS'
  | 'INVALID_STATE';

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const errors = {
  unauthorized: (m = 'Please sign in to continue') => new AppError('UNAUTHORIZED', m, 401),
  forbidden: (m = "You don't have permission to do that") => new AppError('FORBIDDEN', m, 403),
  notFound: (m = 'Not found') => new AppError('NOT_FOUND', m, 404),
  badRequest: (m = 'Bad request', d?: unknown) => new AppError('BAD_REQUEST', m, 400, d),
  conflict: (m = 'Conflict', d?: unknown) => new AppError('CONFLICT', m, 409, d),
  validation: (m = 'Invalid input', d?: unknown) => new AppError('VALIDATION', m, 422, d),
  rateLimited: (m = 'Too many requests, slow down') => new AppError('RATE_LIMITED', m, 429),
  payment: (m = 'Payment error', d?: unknown) => new AppError('PAYMENT_ERROR', m, 402, d),
  invalidState: (m = 'Action not allowed in the current state') =>
    new AppError('INVALID_STATE', m, 409),
};
