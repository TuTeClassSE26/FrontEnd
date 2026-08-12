import type { RefObject } from 'react';
import type { LandingRailItem, ShowcaseRole, ShowcaseTab } from './models';

export interface LandingFlowController {
  activeSection: string;
  showcaseRole: ShowcaseRole;
  showcaseTab: ShowcaseTab;
  startRole: ShowcaseRole;
  snapRootRef: RefObject<HTMLElement>;
  railItems: readonly LandingRailItem[];
  scrollToSection: (id: string) => void;
  setShowcaseRole: (role: ShowcaseRole) => void;
  setShowcaseTab: (tab: ShowcaseTab) => void;
  setStartRole: (role: ShowcaseRole) => void;
}
