import type { ReactNode } from 'react';
import type { CreateClassValidationErrors } from './validation';
import type { CreateClassInput, MockCreatedClass, MockCreateClassScenario } from './models';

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
