import type { ReactNode } from 'react';
import type {
  ClassInvitationDto as GeneratedClassInvitationDto,
  ClassSettingsRequest as GeneratedClassSettingsRequest,
  CreateClassOptionsDto as GeneratedCreateClassOptionsDto,
  CreateClassRequest as GeneratedCreateClassRequest,
  CreateClassResultDto as GeneratedCreateClassResultDto,
  GenerateClassInvitationRequest as GeneratedGenerateClassInvitationRequest,
  GradeLevelOptionDto as GeneratedGradeLevelOptionDto,
  ProblemDetails as GeneratedProblemDetails,
  SubjectOptionDto as GeneratedSubjectOptionDto,
  UploadClassImageResponse as GeneratedUploadClassImageResponse,
} from '../../../shared/api/generated/classes.schema';

// Backend DTO aliases. These remain optional where Swagger currently marks them optional.
export type CreateClassOptionsResponseDto = GeneratedCreateClassOptionsDto;
export type CreateClassRequestDto = GeneratedCreateClassRequest;
export type CreateClassResponseDto = GeneratedCreateClassResultDto;
export type UploadClassImageResponseDto = GeneratedUploadClassImageResponse;
export type ClassSettingsRequestDto = GeneratedClassSettingsRequest;
export type ClassProblemDetailsDto = GeneratedProblemDetails;
export type ClassInvitationResponseDto = GeneratedClassInvitationDto;
export type GenerateClassInvitationRequestDto = GeneratedGenerateClassInvitationRequest;
export type GradeLevelValue = NonNullable<GeneratedGradeLevelOptionDto['value']>;
export type SubjectIdValue = NonNullable<GeneratedSubjectOptionDto['subjectId']>;

// Runtime-checked models used by the Frontend.
export interface ClassSubjectOption {
  subjectId: SubjectIdValue;
  subjectName: string;
}

export interface ClassGradeLevelOption {
  value: GradeLevelValue;
  label: string;
  displayLabel: string;
}

export interface CreateClassOptions {
  subjects: ClassSubjectOption[];
  gradeLevels: ClassGradeLevelOption[];
}

export interface ClassSettings {
  requireStudentApproval: boolean;
  allowStudentLeave: boolean;
  allowStudentViewGrades: boolean;
  allowFeedActivity: boolean;
}

export interface ClassInvitation {
  invitationId: string;
  classId: string;
  inviteCode: string;
  inviteToken: string;
  inviteLink: string;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdByUserId: string;
  createdAt: string;
}

export interface CreateClassFormValues {
  className: string;
  imageFile: File | null;
  uploadedImageUrl: string | null;
  subjectId: string;
  gradeLevel: string;
  description: string;
  requireStudentApproval: boolean;
  preventStudentLeave: boolean;
  allowStudentViewGrades: boolean;
  disableFeed: boolean;
  maxUses: number | null;
  expiresAt: string | null;
}

export interface CreateClassCommand {
  className: string;
  imageUrl: string | null;
  subjectId: string;
  gradeLevel: string;
  description: string | null;
  settings: ClassSettings;
}

export interface CreatedClass {
  classId: string;
  className: string;
  imageUrl: string | null;
  subject: ClassSubjectOption;
  gradeLevel: string;
  description: string | null;
  status: string;
  settings: ClassSettings;
  createdAt: string;
}

export type CreateClassStep = 1 | 2;

export interface CreateClassDraft {
  step: CreateClassStep;
  values: Omit<CreateClassFormValues, 'imageFile'>;
}

export interface CreateClassValidationErrors {
  className?: string;
  imageFile?: string;
  subjectId?: string;
  gradeLevel?: string;
  description?: string;
  maxUses?: string;
  expiresAt?: string;
}

export type CreateClassEditableField = Exclude<
  keyof CreateClassFormValues,
  'imageFile' | 'uploadedImageUrl'
>;

export interface CreateClassFlowController {
  step: CreateClassStep;
  values: CreateClassFormValues;
  options: CreateClassOptions | null;
  createdClass: CreatedClass | null;
  createdInvitation: ClassInvitation | null;
  teacherName?: string;
  errors: CreateClassValidationErrors;
  generalError: string | null;
  traceId: string | null;
  imagePreviewUrl: string | null;
  isImageValidating: boolean;
  isOptionsLoading: boolean;
  isOptionsError: boolean;
  isSubmitting: boolean;
  isUploading: boolean;
  modalContextHolder: ReactNode;
  handleFieldChange: <K extends CreateClassEditableField>(
    field: K,
    value: CreateClassFormValues[K],
  ) => void;
  handleImageChange: (file: File | null) => Promise<void>;
  clearInvalidImageSelection: () => void;
  nextStep: () => void;
  previousStep: () => void;
  handleSubmit: () => Promise<void>;
  handleCancel: () => void;
  handleCreateAnother: () => void;
  goToCreatedClassOverview: () => void;
  leaveCreateFlow: () => void;
  goBack: () => void;
  refetchOptions: () => void;
}
