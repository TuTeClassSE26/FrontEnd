export class StudentOverviewApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'StudentOverviewApiError';
    this.status = status;
  }
}
