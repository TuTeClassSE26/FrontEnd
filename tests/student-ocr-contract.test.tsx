import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { message } from 'antd'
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

  it('keeps the saved image and existing answer on failure without fabricated work or success', async () => {
    const onChange = vi.fn()
    const success = vi.spyOn(message, 'success')
    vi.spyOn(message, 'error').mockImplementation(() => (() => {}) as ReturnType<typeof message.error>)
    render(<StudentEssayAnswerBox value="Bài làm cũ" files={files} onChange={onChange}
      onOcr={vi.fn().mockRejectedValue(new Error('OCR unavailable'))} />)
    fireEvent.click(screen.getByRole('button', { name: 'OCR answer.png' }))
    await waitFor(() => expect(message.error).toHaveBeenCalled())
    expect(screen.getByRole('textbox')).toHaveValue('Bài làm cũ')
    expect(screen.getByRole('button', { name: 'OCR answer.png' })).toBeEnabled()
    expect(screen.queryByRole('region', { name: 'Bản nhận diện OCR' })).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
    expect(success).not.toHaveBeenCalled()
  })

  it('previews actual raw text, applies it exactly once, and reports success only after saving', async () => {
    const text = 'x = 1\n$x^{2}=1$'
    let finishSave!: () => void
    const apply = vi.fn(() => new Promise<void>(resolve => { finishSave = resolve }))
    const success = vi.spyOn(message, 'success')
    const onChange = vi.fn()
    render(<StudentEssayAnswerBox value="Old" files={files} onChange={onChange} onApplyOcr={apply}
      onOcr={vi.fn().mockResolvedValue({ extractedText: text, confidence: 0,
        studentSteps: [{ stepNumber: 1, text: 'x = 1', formulaLatex: undefined }] })} />)
    fireEvent.click(screen.getByRole('button', { name: 'OCR answer.png' }))
    await screen.findByRole('region', { name: 'Bản nhận diện OCR' })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Chèn và lưu nội dung OCR' }))
    expect(apply).toHaveBeenCalledWith(text)
    expect(success).not.toHaveBeenCalled()
    await act(async () => finishSave())
    expect(success).toHaveBeenCalledWith('Đã lưu nội dung OCR vào bài làm.')
  })

  it('ignores OCR completion after navigating to another question', async () => {
    let finish!: (value: { extractedText: string }) => void
    const ocr = vi.fn(() => new Promise<{ extractedText: string }>(resolve => { finish = resolve }))
    const view = render(<StudentEssayAnswerBox key="q1" value="" files={files} onOcr={ocr} />)
    fireEvent.click(screen.getByRole('button', { name: 'OCR answer.png' }))
    view.rerender(<StudentEssayAnswerBox key="q2" value="New question" files={files} onOcr={ocr} />)
    await act(async () => finish({ extractedText: 'Obsolete work' }))
    expect(screen.queryByRole('region', { name: 'Bản nhận diện OCR' })).toBeNull()
    expect(screen.getByRole('textbox')).toHaveValue('New question')
  })
})
