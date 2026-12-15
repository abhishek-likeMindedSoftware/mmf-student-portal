import { isApiError, messageForCode } from '@shared';

/** The message alone, for form-level errors. */
export const errorText = (error: unknown, t: (k: string, d: string) => string): string => {
  if (isApiError(error)) return error.errorCode ? t(`errors.${error.errorCode}`, messageForCode(error.errorCode, error.message)) : error.message;
  return t('errors.SERVER_ERROR', messageForCode('SERVER_ERROR'));
};
