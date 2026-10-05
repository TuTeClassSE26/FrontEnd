import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { StudentEssayAnswerBox } from '@/features/submissions/components/student/attempt/StudentEssayAnswerBox'
import { ocrEssayAnswerFile } from '@/features/submissions/api/studentAttempts.api'
import { apiClient } from '@/services/api/apiClient'

vi.mock('@/services/api/apiClient', () => ({ apiClient: { post: vi.fn() } }))
const files = [{ attachmentId: 'image-1', originalName: 'answer.png', contentType: 'image/png', url: '/saved-image' }]

describe('student persisted-image OCR', () => {
  it('calls only the scoped Student endpoint with no body and keeps confidence zero', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: { extractedText: 'x = 1', confidence: 0 } })
    expect(await ocrEssayAnswerFile('attempt', 'question', 'image')).toEqual({ extractedText: 'x = 1', confidence: 0 })
    expect(apiClient.post).toHaveBeenLastCalledWith('/api/student/attempts/attempt/questions/question/files/image/ocr', undefined, { timeout: 60_000 })
  })

  it.each([401, 403, 404, 503])('propagates %s without trying a Teacher fallback', async status => {
    vi.mocked(apiClient.post).mockClear()
    const error = { response: { status } }
    vi.mocked(apiClient.post).mockRejectedValueOnce(error)
    await expect(ocrEssayAnswerFile('a', 'q', 'f')).rejects.toBe(error)
    expect(apiClient.post).toHaveBeenCalledTimes(1)
  })

  it.each([null, {}, { extractedText: '' }, { extractedText: '  ' }])('rejects empty/malformed recognition %j', async data => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data })
    await expect(ocrEssayAnswerFile('a', 'q', 'f')).rejects.toThrow('OCR không nhận diện')
  })

  it('hides OCR actions and preview while preserving manual answer editing', () => {
    const onChange = vi.fn()
    const ocr = vi.fn()
    const apply = vi.fn()
    render(<StudentEssayAnswerBox value="Bài làm cũ" files={files} onChange={onChange} onOcr={ocr} onApplyOcr={apply} />)
    expect(screen.queryByRole('button', { name: /OCR/ })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Bản nhận diện OCR' })).toBeNull()
    expect(screen.queryByText('Đang nhận diện hoặc lưu nội dung…')).toBeNull()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Bài làm mới' } })
    expect(onChange).toHaveBeenCalledWith('Bài làm mới')
    expect(ocr).not.toHaveBeenCalled()
    expect(apply).not.toHaveBeenCalled()
  })
})