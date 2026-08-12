export class ProfileApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ProfileApiError';
    this.status = status;
  }
}
