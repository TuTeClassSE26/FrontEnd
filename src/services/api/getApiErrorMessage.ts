import axios from 'axios';
import type { ApiValidationError } from '@/services/api/apiResponse.types';

interface BackendErrorResponse extends ApiValidationError {
  title?: string;
  message?: string;
  detail?: string;
  code?: string;
}

export function getApiErrorMessage(
  error: unknown,
  fallbackMessage = 'Đã xảy ra lỗi không xác định.',
  codeMessages: Readonly<Record<string, string>> = {},
): string {
  if (!axios.isAxiosError<BackendErrorResponse>(error)) {
    return error instanceof Error ? error.message : fallbackMessage;
  }

  const data = error.response?.data;
  if (!data) {
    return error.message ?? fallbackMessage;
  }

  const validationErrors = data.errors;
  const firstValidationMessage = validationErrors
    ? Object.values(validationErrors).flat().filter(Boolean)[0]
    : undefined;

  if (firstValidationMessage) {
    return firstValidationMessage;
  }

  if (data.code && codeMessages[data.code]) {
    return codeMessages[data.code];
  }

  if (data.title && data.title !== 'Validation failed') {
    return data.title;
  }

  if (data.message) {
    return data.message;
  }

  if (data.detail) {
    return data.detail;
  }

  if (data.title) {
    return data.title;
  }

  return error.message ?? fallbackMessage;
}
