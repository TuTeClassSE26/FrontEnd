import { HealthStatus } from '../../features/health/components/HealthStatus';
import { useApiHealth } from '../../features/health/hooks/useApiHealth';

export function HealthPage() {
  const health = useApiHealth();
  return <HealthStatus health={health} />;
}
