// Side-effect import for tests that render math (AssignmentRichContent): loads mathpix-markdown before they run.
// Kept out of tests/setup.ts so the other test files do not pay for it.
import { loadMathpixMarkdown } from '@/shared/components/question-content/mathpixMarkdown'

await loadMathpixMarkdown()
