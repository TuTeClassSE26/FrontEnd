import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const projectRoot = process.cwd()
const root = resolve(projectRoot, 'src/features/assignments')
const filesUnder = (directory: string): string[] => {
  if (!existsSync(directory)) return []
  return readdirSync(directory).flatMap((name) => {
    const path = resolve(directory, name)
    return statSync(path).isDirectory() ? filesUnder(path) : [path]
  })
}

describe('assignment feature architecture', () => {
  it('keeps thin assignment route pages and the public facade', () => {
    const pages = filesUnder(resolve(root, 'pages')).filter((file) => file.endsWith('.tsx'))
    expect(pages.map((file) => file.split(/[\\/]/).at(-1)).sort()).toEqual([
      'AssignmentAiGeneratePage.tsx',
      'AssignmentUploadPage.tsx',
      'AssignmentWorkflowPage.tsx',
      'StudentAssignmentListPage.tsx',
      'TeacherAssignmentBankPage.tsx',
      'TeacherAssignmentGradingPage.tsx',
      'TeacherAssignmentListPage.tsx',
      'TeacherMockPrePublishAssignmentPage.tsx',
      'TeacherRestoredAssignmentEditorPage.tsx',
    ])
    expect(readFileSync(resolve(root, 'index.ts'), 'utf8')).toContain("export { AssignmentJobTracker }")
  })

  it('does not keep retired ExamImport modules or endpoints outside API', () => {
    const retired = ['api/examImports.api.ts', 'hooks/useExamImport.ts', 'types/examImport.types.ts', 'services/examImportJobStorage.ts']
    retired.forEach((path) => expect(existsSync(resolve(root, path))).toBe(false))
    const nonApiFiles = filesUnder(root).filter((file) => !file.includes(`${resolve(root, 'api')}`))
    nonApiFiles.forEach((file) => expect(readFileSync(file, 'utf8')).not.toMatch(/['"]\/api\//))
  })

  it('keeps the read-only student preview and original exam pane without the retired source tab', () => {
    const editor = resolve(root, 'components/teacher/editor')
    expect(existsSync(resolve(editor, 'StudentQuestionPreview.tsx'))).toBe(true)
    expect(existsSync(resolve(editor, 'OriginalExamPreview.tsx'))).toBe(true)
    expect(existsSync(resolve(editor, 'ReviewQuestionPicker.tsx'))).toBe(true)
    expect(existsSync(resolve(editor, 'SourceDocumentPreview.tsx'))).toBe(false)
    expect(existsSync(resolve(editor, 'BboxOverlay.tsx'))).toBe(false)
    expect(existsSync(resolve(editor, 'QuestionNavigator.tsx'))).toBe(false)
    expect(readFileSync(resolve(editor, 'AssignmentEditorScreen.tsx'), 'utf8')).toContain('StudentQuestionPreview')
    expect(readFileSync(resolve(editor, 'AssignmentEditorScreen.tsx'), 'utf8')).toContain('OriginalExamPreview')
    expect(readFileSync(resolve(editor, 'AssignmentEditorScreen.tsx'), 'utf8')).toContain('ReviewQuestionPicker')
    expect(readFileSync(resolve(editor, 'AssignmentEditorScreen.tsx'), 'utf8')).toContain('Splitter')
    expect(readFileSync(resolve(editor, 'StudentQuestionPreview.tsx'), 'utf8')).toContain('mode="answerKey"')
    expect(readFileSync(resolve(editor, 'StudentQuestionPreview.tsx'), 'utf8')).toContain('showNavigation={false}')
    expect(readFileSync(resolve(editor, 'StudentQuestionPreview.tsx'), 'utf8')).toContain('isCorrect: option.isCorrect')
    expect(readFileSync(resolve(editor, 'StudentQuestionPreview.tsx'), 'utf8')).not.toContain('Góc nhìn học sinh')
    expect(readFileSync(resolve(editor, 'StudentQuestionPreview.tsx'), 'utf8')).not.toContain('Tài liệu gốc')
    expect(readFileSync(resolve(editor, 'OriginalExamPreview.tsx'), 'utf8')).not.toContain('Tài liệu gốc')
    expect(readFileSync(resolve(editor, 'OriginalExamPreview.tsx'), 'utf8')).toContain('iframe')
    expect(readFileSync(resolve(editor, 'OriginalExamPreview.tsx'), 'utf8')).not.toContain('loadAssignmentPdf')
    expect(existsSync(resolve(root, 'utils/assignmentPdfDocument.ts'))).toBe(false)
    expect(readFileSync(resolve(editor, 'StudentQuestionPreview.tsx'), 'utf8')).toContain('teacher-exam-import__sample-answer')
    expect(readFileSync(resolve(editor, 'StudentQuestionPreview.tsx'), 'utf8')).toContain('teacher-exam-import__sample-answer-placeholder')
    expect(readFileSync(resolve(editor, 'QuestionEditor.tsx'), 'utf8')).toContain('Đáp án mẫu / gợi ý chấm')
    // The AI prompt box (auto-sized) lives in the AI assist panel of the question editor.
    expect(readFileSync(resolve(editor, 'QuestionAiAssistPanel.tsx'), 'utf8')).toContain('autoSize')
    expect(readFileSync(resolve(editor, 'QuestionEditor.tsx'), 'utf8')).not.toContain('Lưu câu')
    expect(readFileSync(resolve(editor, 'QuestionEditor.tsx'), 'utf8')).not.toContain('Điền đủ nội dung')
    expect(readFileSync(resolve(editor, 'StudentQuestionPreview.tsx'), 'utf8')).not.toContain('Điền đủ nội dung')
    expect(readFileSync(resolve(editor, 'QuestionEditor.tsx'), 'utf8')).toContain('QuestionAiAssistPanel')
    expect(readFileSync(resolve(editor, 'QuestionAiAssistPanel.tsx'), 'utf8')).toContain('Sửa bằng AI')
    expect(readFileSync(resolve(editor, 'QuestionAiAssistPanel.tsx'), 'utf8')).toContain('Gửi cho AI')
    expect(readFileSync(resolve(editor, 'AssignmentEditorScreen.tsx'), 'utf8')).toContain('EditorSaveIndicator')
  })

  it('keeps background tracking without a standalone processing screen', () => {
    const processing = resolve(root, 'components/teacher/processing')
    expect(existsSync(resolve(processing, 'AssignmentJobTracker.tsx'))).toBe(true)
    expect(existsSync(resolve(processing, 'AssignmentProcessingScreen.tsx'))).toBe(false)
    expect(existsSync(resolve(processing, 'AssignmentProcessingContainer.tsx'))).toBe(false)
    expect(existsSync(resolve(processing, 'ProcessingProgress.tsx'))).toBe(false)
    expect(existsSync(resolve(processing, 'ProcessingErrorPanel.tsx'))).toBe(false)
    const uploadPage = readFileSync(resolve(root, 'pages/teacher/AssignmentUploadPage.tsx'), 'utf8')
    expect(uploadPage).toContain('teacherAssignmentsPath')
    expect(uploadPage).not.toContain('teacherAssignmentWorkflowPath')
  })

  it('routes HTTP through apiClient and has no empty feature folders', () => {
    filesUnder(resolve(root, 'api')).filter((file) => file.endsWith('.api.ts')).forEach((file) => expect(readFileSync(file, 'utf8')).toContain('apiClient'))
    const walk = (directory: string) => {
      const entries = readdirSync(directory)
      expect(entries.length, `${directory} should not be empty`).toBeGreaterThan(0)
      entries.forEach((name) => { const path = resolve(directory, name); if (statSync(path).isDirectory()) walk(path) })
    }
    walk(root)
  })

  it('uses public facades for class and schedule data', () => {
    const workflow = readFileSync(resolve(root, 'components/teacher/AssignmentWorkflowContainer.tsx'), 'utf8')
    const upload = readFileSync(resolve(root, 'components/teacher/upload/AssignmentUploadContainer.tsx'), 'utf8')
    const settings = readFileSync(resolve(root, 'hooks/teacher/useAssignmentPublicationSettings.ts'), 'utf8')
    const publish = readFileSync(resolve(root, 'hooks/teacher/usePublishAssignment.ts'), 'utf8')
    const schedulesFacade = readFileSync(resolve(projectRoot, 'src/features/schedules/index.ts'), 'utf8')
    expect(workflow).toContain("from '@/features/classes'")
    expect(upload).toContain("from '@/features/classes'")
    expect(upload).not.toContain('@/features/classes/')
    expect(settings).toContain("from '@/features/schedules'")
    expect(settings).not.toContain('/features/schedules/hooks/')
    expect(publish).toContain("from '@/features/schedules'")
    expect(publish).not.toContain('/features/schedules/hooks/')
    expect(schedulesFacade).toContain("export { scheduleQueryKeys } from './hooks/scheduleQueryKeys'")
  })

  it('keeps workflow navigation in the compact header', () => {
    const workflow = readFileSync(resolve(root, 'components/teacher/AssignmentWorkflowContainer.tsx'), 'utf8')
    const styles = readFileSync(resolve(root, 'components/teacher/assignment-workflow.css'), 'utf8')
    expect(workflow).toContain('teacher-assignment-workflow__controls')
    expect(workflow).not.toContain('teacher-assignment-workflow__step-actions')
    expect(styles).toMatch(/\.teacher-assignment-workflow__controls \{[^}]*display: grid;[^}]*grid-template-columns: 150px 340px 230px;/)
    expect(workflow).toContain('teacher-assignment-workflow__leading-action')
    expect(styles).toMatch(/\.teacher-assignment-workflow__steps \{[^}]*width: 340px;[^}]*background: transparent;/)
    expect(styles).toMatch(/\.teacher-assignment-workflow__steps \{[^}]*display: grid !important;[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/)
    expect(styles).toMatch(/\.teacher-assignment-workflow__steps \.ant-steps-item:first-child::after \{[^}]*right: -50%;[^}]*left: 50%;/)
    expect(styles).toMatch(/\.teacher-assignment-workflow__steps \.ant-steps-item-icon \{[^}]*border-radius: 50%;/)
    expect(styles).toMatch(/\.teacher-exam-import__option-row \.ant-radio,[\s\S]*\.teacher-exam-import__option-row \.ant-checkbox \{ top: 0; \}/)
    expect(workflow).not.toContain('Quay về bài tập')
  })

  it('locks desktop workflow scrolling to the content panels', () => {
    const styles = readFileSync(resolve(root, 'components/teacher/assignment-workflow.css'), 'utf8')
    expect(styles).toMatch(/@media \(min-width: 921px\)[\s\S]*\.teacher-workspace__main:has\(> \.teacher-assignment-workflow\)[\s\S]*height: calc\(100dvh - 62px\);[\s\S]*overflow: hidden;/)
    expect(styles).toMatch(/\.teacher-exam-import__review-layout \{[^}]*min-height: 0;[^}]*flex: 1;[^}]*overflow: hidden;/)
    expect(styles).toMatch(/@media \(max-width: 920px\)[\s\S]*\.teacher-assignment-workflow\.teacher-exam-import--review \{[^}]*height: auto;[^}]*overflow: visible;/)
  })

  it('keeps the original exam pane and editor workspace responsive', () => {
    const styles = readFileSync(resolve(root, 'components/teacher/assignment-workflow.css'), 'utf8')
    expect(styles).toMatch(/\.teacher-exam-import__source > header \{[^}]*min-height: 54px;[^}]*padding: 7px 14px;/)
    expect(styles).toMatch(/\.teacher-exam-import__preview-heading > span \{[^}]*color: #77879a;[^}]*font-size: 14px;/)
    expect(styles).toMatch(/\.teacher-exam-import__review-layout \{[^}]*display: flex;/)
    expect(styles).toMatch(/\.teacher-exam-import__splitter \{/)
    expect(styles).toMatch(/\.teacher-exam-import__workspace-head \{[^}]*grid-template-columns: 1fr auto 1fr;/)
    expect(styles).toMatch(/\.teacher-exam-import__workspace-actions \{/)
    expect(styles).toMatch(/\.teacher-exam-import__question-select \{[^}]*width: 140px;/)
    expect(styles).toMatch(/\.teacher-exam-import__question-picker \{/)
    expect(styles).toMatch(/\.teacher-exam-import__question-picker-grid \{[^}]*max-height: min\(240px, 50vh\);/)
    expect(styles).toMatch(/\.teacher-exam-import__source-frame \{/)
    expect(styles).toMatch(/\.teacher-exam-import__workspace-body \{[^}]*display: flex;[^}]*flex-direction: column;[^}]*overflow-y: auto;[^}]*padding: 12px;/)
    expect(styles).toMatch(/\.teacher-exam-import__student-preview \.assignment-question-player__card \{[^}]*max-height: none;/)
    expect(styles).toMatch(/\.teacher-exam-import__editor \{[^}]*grid-template-columns: minmax\(0, 1fr\);[^}]*gap: 10px;[^}]*padding: 14px;/)
    expect(styles).toMatch(/\.teacher-exam-import__editor-live \{[^}]*overflow-x: auto;/)
    expect(styles).toMatch(/\.teacher-exam-import__option-row \{[^}]*padding: 6px;/)
    expect(styles).toMatch(/\.teacher-exam-import__question-card\.is-active/)
  })

  it('keeps Session Detail assignment data in schedules with only the chooser integration', () => {
    const detailModal = resolve(projectRoot, 'src/features/schedules/components/session-detail/ScheduleDetailModal.tsx')
    const allowedChooserImport = "from '@/features/assignments/components/teacher/list/AssignmentSourceChooserModal'"
    // The student schedule only borrows the public "open this assignment" hook; the session data stays in schedules.
    const studentPage = resolve(projectRoot, 'src/features/schedules/pages/StudentSchedulePage.tsx')
    const allowedOpenerImport = "import { useOpenStudentAssignmentById } from '@/features/assignments'"
    const scheduleFiles = filesUnder(resolve(projectRoot, 'src/features/schedules'))
      .filter((file) => /\.[jt]sx?$/.test(file))
    scheduleFiles.forEach((file) => {
      const source = readFileSync(file, 'utf8')
      if (file === detailModal) {
        expect(source).toContain(allowedChooserImport)
        expect(source.replace(allowedChooserImport, '')).not.toContain('@/features/assignments')
      } else if (file === studentPage) {
        expect(source).toContain(allowedOpenerImport)
        expect(source.replace(allowedOpenerImport, '')).not.toContain('@/features/assignments')
      } else {
        expect(source).not.toContain('@/features/assignments')
      }
    })
    expect(readFileSync(resolve(projectRoot, 'src/features/schedules/types/schedule.types.ts'), 'utf8'))
      .toContain('assignments: SessionAssignmentSummaryDto[]')
  })

  it('uses scoped question-card controls', () => {
    const styles = readFileSync(resolve(root, 'components/teacher/assignment-workflow.css'), 'utf8')
    expect(styles).toMatch(/\.teacher-exam-import__question-card-header \{[^}]*grid-template-columns:/)
    expect(styles).toMatch(/\.teacher-exam-import__question-type button\.is-active/)
  })

  it('does not keep the retired MSW mock layer', () => {
    expect(existsSync(resolve(projectRoot, 'src/mocks/assignmentImport.data.ts'))).toBe(false)
    expect(existsSync(resolve(projectRoot, 'src/mocks/assignmentImport.handlers.ts'))).toBe(false)
    expect(existsSync(resolve(projectRoot, 'src/mocks/browser.ts'))).toBe(false)
    expect(existsSync(resolve(projectRoot, 'public/mockServiceWorker.js'))).toBe(false)
  })

  it('does not import the retired MSW runtime', () => {
    const forbidden = /(?:from\s+['"]msw|mockServiceWorker|enableMocks)/
    const violations = [resolve(projectRoot, 'src'), resolve(projectRoot, 'tests')]
      .flatMap((directory) => filesUnder(directory))
      .filter((file) => /\.tsx?$/.test(file))
      .filter((file) => file !== resolve(projectRoot, 'tests/assignments/list/assignment-architecture.test.ts'))
      .filter((file) => forbidden.test(readFileSync(file, 'utf8')))
    expect(violations).toEqual([])
  })

  it('uses shared question rendering without a submissions-to-assignments dependency', () => {
    const facade = readFileSync(resolve(root, 'index.ts'), 'utf8')
    const submissionFiles = filesUnder(resolve(projectRoot, 'src/features/submissions'))
      .filter((file) => /\.[jt]sx?$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
    expect(facade).toContain('AssignmentQuestionPlayer')
    expect(existsSync(resolve(projectRoot, 'src/shared/components/question-content/AssignmentQuestionPlayer.tsx'))).toBe(true)
    expect(readFileSync(resolve(projectRoot, 'src/shared/components/question-content/AssignmentQuestionPlayer.tsx'), 'utf8')).toContain('showNavigation')
    expect(readFileSync(resolve(projectRoot, 'src/features/submissions/components/student/attempt/AttemptQuestionView.tsx'), 'utf8')).not.toContain('isCorrect')
    submissionFiles.forEach((source) => expect(source).not.toMatch(/@\/features\/assignments/))
  })

  it('renders AI content through mathpix-markdown-it', () => {
    const renderer = resolve(projectRoot, 'src/shared/components/question-content/AssignmentRichContent.tsx')
    const helper = resolve(projectRoot, 'src/shared/components/question-content/mathpixMarkdown.ts')
    const player = readFileSync(resolve(projectRoot, 'src/shared/components/question-content/AssignmentQuestionPlayer.tsx'), 'utf8')
    expect(existsSync(renderer)).toBe(true)
    expect(existsSync(helper)).toBe(true)
    const helperSource = readFileSync(helper, 'utf8')
    expect(helperSource).toContain("import('mathpix-markdown-it")
    expect(helperSource).toContain('es5/bundle.js')
    expect(helperSource).toContain('markdownToHTML')
    expect(helperSource).toContain('Mathpix-styles')
    expect(readFileSync(renderer, 'utf8')).toContain('dangerouslySetInnerHTML')
    expect(player).toContain('AssignmentRichContent')
  })
})
