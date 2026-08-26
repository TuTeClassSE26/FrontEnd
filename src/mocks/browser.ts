import { setupWorker } from 'msw/browser'
import { assignmentImportHandlers } from './assignmentImport.handlers'

export const mockWorker = setupWorker(...assignmentImportHandlers)
