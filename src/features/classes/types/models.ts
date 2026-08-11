export interface CreateClassInput {
  className: string;
  subjectId: string;
  description: string;
}

export interface MockSubject { id: string; name: string; }

export interface MockCreatedClass extends CreateClassInput {
  classId: string;
  subjectName: string;
  createdAt: string;
  status: 'mock';
}

export type MockCreateClassScenario = 'success' | 'duplicate' | 'network';
