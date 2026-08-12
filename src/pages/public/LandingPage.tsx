import { LandingScreen } from '../../features/landing/components/LandingScreen';
import { useLandingFlow } from '../../features/landing/hooks/useLandingFlow';

export function LandingPage() {
  const flow = useLandingFlow();
  return <LandingScreen flow={flow} />;
}
