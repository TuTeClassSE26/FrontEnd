export interface ClassInvitationDto {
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

export interface ClassInvitationsListDto {
  classId: string;
  className: string;
  items: ClassInvitationDto[];
}

export interface CreateInvitationRequest {
  maxUses?: number | null;
  expiresAt?: string | null;
}

export interface UpdateInvitationRequest {
  maxUses?: number | null;
  expiresAt?: string | null;
  isActive: boolean;
}

export type InvitationStatusType = 'Active' | 'MaxUsesReached' | 'Expired' | 'Inactive';
