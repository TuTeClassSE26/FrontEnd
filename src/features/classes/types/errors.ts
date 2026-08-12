export type CreateClassErrorCode =
  | 'DUPLICATE_CLASS_NAME'
  | 'NETWORK_ERROR'
  | 'CLASS_API_UNAVAILABLE'
  | 'VALIDATION_ERROR';

export class CreateClassError extends Error {
  constructor(public readonly code: CreateClassErrorCode, message: string) {
    super(message);
    this.name = 'CreateClassError';
  }
}
