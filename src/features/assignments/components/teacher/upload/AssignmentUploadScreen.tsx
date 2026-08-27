import type { AssignmentUploadFormProps } from './AssignmentUploadForm'
import { AssignmentUploadForm } from './AssignmentUploadForm'
import '../assignment-workflow.css'

export function AssignmentUploadScreen(props: AssignmentUploadFormProps) {
  return <AssignmentUploadForm {...props} />
}
