import type { ErrorCode } from './errorCodes';

/** What every failed call looks like to a page: one shape, whether it came from the mock or the live API. */
export interface ApiError {
  status: number;
  errorCode: ErrorCode | null;
  message: string;
  /** Field-level validation messages (`VALIDATION_FAILED`). */
  errors?: Record<string, string[]>;
}

export const isApiError = (e: unknown): e is ApiError =>
  typeof e === 'object' && e !== null && 'status' in e && 'message' in e && 'errorCode' in e;
