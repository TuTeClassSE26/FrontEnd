import type { ReactNode } from 'react';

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

export interface CreateClassValidationErrors {
  className?: string;
  subjectId?: string;
  description?: string;
}

export interface CreateClassFlowController {
  values: CreateClassInput;
  createdClass: MockCreatedClass | null;
  errors: CreateClassValidationErrors;
  generalError: string | null;
  scenario: MockCreateClassScenario;
  mockMode: boolean;
  showMockTools: boolean;
  isSubmitting: boolean;
  modalContextHolder: ReactNode;
  setScenario: (scenario: MockCreateClassScenario) => void;
  handleFieldChange: <K extends keyof CreateClassInput>(field: K, value: CreateClassInput[K]) => void;
  handleSubmit: () => Promise<void>;
  handleCancel: () => void;
  handleCreateAnother: () => void;
  leaveCreateFlow: () => void;
  goBack: () => void;
}
