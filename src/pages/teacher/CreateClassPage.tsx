import { CreateClassScreen } from '../../features/classes/components/CreateClassScreen';
import { useCreateClassFlow } from '../../features/classes/hooks/useCreateClassFlow';

export function CreateClassPage() {
  const flow = useCreateClassFlow();
  return <CreateClassScreen flow={flow} />;
}
