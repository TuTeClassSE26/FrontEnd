import { avatarService } from './avatarService';
import { changePasswordService } from './changePasswordService';
import { profileDetailsService } from './profileDetailsService';
import { sessionsService } from './sessionsService';
import { teacherBankService } from './teacherBankService';

/** Compatibility facade. New source should import the use-case service directly. */
export const profileService = {
  ...profileDetailsService,
  ...teacherBankService,
  ...avatarService,
  ...changePasswordService,
  ...sessionsService,
};

export { toProfileError } from './profileMappers';
export type * from '../types';
