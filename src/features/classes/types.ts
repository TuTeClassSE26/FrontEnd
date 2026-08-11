export interface CreateClassInput {
  className: string;
  subjectId: string;
  description: string;
}

export interface MockSubject {
  id: string;
  name: string;
}

export interface MockCreatedClass extends CreateClassInput {
  classId: string;
  subjectName: string;
  createdAt: string;
  status: 'mock';
}

export type MockCreateClassScenario = 'success' | 'duplicate' | 'network';

export type CreateClassErrorCode =
  | 'DUPLICATE_CLASS_NAME'
  | 'NETWORK_ERROR'
  | 'CLASS_API_UNAVAILABLE'
  | 'VALIDATION_ERROR';

export class CreateClassError extends Error {
  constructor(
    public readonly code: CreateClassErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'CreateClassError';
  }
}
