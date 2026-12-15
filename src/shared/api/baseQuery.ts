import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import type { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import type { ApiError } from './apiError';
import { messageForCode, type ErrorCode } from './errorCodes';
import type { ApiResponse } from './types';

export interface AxiosQueryArgs {
  url: string;
  method?: AxiosRequestConfig['method'];
  /** JSON body, or FormData for uploads. */
  body?: unknown;
  params?: Record<string, unknown>;
}

/** Converts a failed axios call into the single ApiError shape (plan 8.1 envelope). */
export function toApiError(err: unknown): ApiError {
  const e = err as AxiosError<ApiResponse<{ errors?: Record<string, string[]> } | null>>;
  if (!e.response) return { status: 0, errorCode: 'NETWORK_ERROR', message: messageForCode('NETWORK_ERROR') };
  const body = e.response.data;
  const errorCode = (body?.errorCode ?? null) as ErrorCode | null;
  return {
    status: e.response.status,
    errorCode,
    message: body?.message || messageForCode(errorCode),
    errors: body?.data?.errors,
  };
}

/** RTK Query base query: unwraps `{ data }` from the envelope and returns a typed ApiError on failure. */
export const axiosBaseQuery =
  (client: AxiosInstance): BaseQueryFn<AxiosQueryArgs, unknown, ApiError> =>
  async ({ url, method = 'GET', body, params }) => {
    try {
      const res = await client.request<ApiResponse<unknown>>({ url, method, data: body, params });
      // RTK Query rejects `undefined`, but `null` is a valid result (for example "no current claim").
      return { data: res.data.data ?? null };
    } catch (err) {
      return { error: toApiError(err) };
    }
  };
