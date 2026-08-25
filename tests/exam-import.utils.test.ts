import { describe, expect, it } from 'vitest'
import { bboxToPercentStyle } from '@/features/assignments/utils/bbox.utils'
import { validateExamImportFile } from '@/features/assignments/utils/examImportValidation'

describe('exam import validation', () => {
  it('accepts PDF and DOCX within the configured limit', () => {
    expect(validateExamImportFile(new File(['pdf'], 'exam.pdf', { type: 'application/pdf' }), 20)).toBeNull()
    expect(validateExamImportFile(new File(['docx'], 'exam.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 20)).toBeNull()
  })

  it('rejects empty, unsupported, and oversized files', () => {
    expect(validateExamImportFile(new File([], 'empty.pdf', { type: 'application/pdf' }), 20)?.code).toBe('EMPTY')
    expect(validateExamImportFile(new File(['x'], 'exam.txt', { type: 'text/plain' }), 20)?.code).toBe('TYPE')
    expect(validateExamImportFile(new File([new Uint8Array(2 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' }), 1)?.code).toBe('SIZE')
  })
})

describe('bbox overlay conversion', () => {
  it('converts normalized coordinates to percentages and clamps invalid values', () => {
    expect(bboxToPercentStyle({ x: 0.1, y: 0.2, width: 0.5, height: 0.25 })).toEqual({ left: '10%', top: '20%', width: '50%', height: '25%' })
    expect(bboxToPercentStyle({ x: -1, y: 2, width: 3, height: -2 })).toEqual({ left: '0%', top: '100%', width: '100%', height: '0%' })
  })
})

