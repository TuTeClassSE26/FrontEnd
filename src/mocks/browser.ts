import { setupWorker } from 'msw/browser'
import { examImportHandlers } from './examImport.handlers'

export const mockWorker = setupWorker(...examImportHandlers)

