export type ShowcaseRole = 'teacher' | 'student';
export type ShowcaseTab = 'overview' | 'schedule' | 'assignment' | 'documents' | 'discussion';

export interface LandingRailItem {
  readonly id: string;
  readonly label: string;
}
