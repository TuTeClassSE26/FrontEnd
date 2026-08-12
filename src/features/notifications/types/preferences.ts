export interface NotificationPreferences {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  frequency: 'instant' | 'daily' | 'weekly';
}
