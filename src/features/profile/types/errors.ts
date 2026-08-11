export interface BackendProblemDetails {
  status?: number;
  title?: string;
  errors?: Record<string, string[]> | null;
}

export class ProfileApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ProfileApiError';
    this.status = status;
  }
}
