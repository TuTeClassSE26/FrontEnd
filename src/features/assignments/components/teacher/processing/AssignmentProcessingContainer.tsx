import type { AssignmentImportJob } from '../../../types/assignmentImport.types'
import { AssignmentProcessingScreen } from './AssignmentProcessingScreen'

export function AssignmentProcessingContainer(props: { job: AssignmentImportJob; onBack: () => void; onContinue: () => void }) {
  return <AssignmentProcessingScreen {...props} />
}
