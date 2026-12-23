import { AssignmentRichTextEditor } from '@/features/assignments'
import { ReloadOutlined,StarOutlined } from '@ant-design/icons'
import { Alert,Button,Modal,Space } from 'antd'
import type { useRubricEditor } from '../../hooks/useRubricEditor'
import { useTeacherReferencePreviews } from '../../hooks/useTeacherReferencePreviews'
import { attachRubricReference } from '../../services/rubricTeacherReference'

type Props = Pick<ReturnType<typeof useRubricEditor>, 'isFeedbackModalOpen' | 'isGenerating' | 'setIsFeedbackModalOpen' | 'teacherFeedback' | 'setTeacherFeedback' | 'isRegradeModalOpen' | 'savingRef' | 'setIsRegradeModalOpen' | 'confirmRetryRef' | 'isSaving' | 'pendingRubricToSave' | 'executeSave'> & { handleTriggerAiGeneration: (feedback?: string) => void }

export function RubricEditorDialogs({ isFeedbackModalOpen, isGenerating, setIsFeedbackModalOpen, teacherFeedback, handleTriggerAiGeneration, setTeacherFeedback, isRegradeModalOpen, savingRef, setIsRegradeModalOpen, confirmRetryRef, isSaving, pendingRubricToSave, executeSave }: Props) {
  const resolveReferencePreview = useTeacherReferencePreviews(teacherFeedback)
  return <>
        {/* Modal: Giáo viên gửi Feedback/Gợi ý chỉnh sửa để AI tạo lại Barem */}
        <Modal
          open={isFeedbackModalOpen}
          centered
          closable={!isGenerating}
          mask={{ closable: !isGenerating }}
          title={
            <div style={{ textAlign: 'center', width: '100%', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
              <Space align="center" style={{ justifyContent: 'center' }}>
                <ReloadOutlined style={{ color: '#0284c7' }} />
                <span>Yêu cầu AI chỉnh Barem</span>
              </Space>
            </div>
          }
          onCancel={() => !isGenerating&&setIsFeedbackModalOpen(false)}
          footer={[
            <Button key="cancel" onClick={() => setIsFeedbackModalOpen(false)} disabled={isGenerating}>
              Hủy bỏ
            </Button>,
            <Button
              key="submit"
              type="primary"
              icon={<StarOutlined />}
              loading={isGenerating}
              onClick={() => {
                const currentFeedback=teacherFeedback
                setIsFeedbackModalOpen(false)
                handleTriggerAiGeneration(currentFeedback)
              }}
            >
              Tạo lại Barem
            </Button>,
          ]}
        >
          <div style={{ marginTop: 12, marginBottom: 8, fontWeight: 600, color: '#334155', fontSize: 13.5 }}>
            Gợi ý điều chỉnh:
          </div>
          <AssignmentRichTextEditor
            label="Gợi ý điều chỉnh"
            value={teacherFeedback}
            onChange={(val) => setTeacherFeedback(val)}
            enableAttachments={true}
            attachmentsBelow
            onUploadAttachment={attachRubricReference}
            resolveAttachment={resolveReferencePreview}
            compact
          />
        </Modal>

        {/* Modal: Xác nhận Regrade khi sửa barem đã chốt */}
        <Modal
          open={isRegradeModalOpen}
          title="Cập nhật Barem &amp; Chấm lại"
          onCancel={() => { if(!savingRef.current) setIsRegradeModalOpen(false) }}
          footer={confirmRetryRef.current? [<Button key="retry" type="primary" loading={isSaving} onClick={() => { if(pendingRubricToSave) void executeSave(pendingRubricToSave, confirmRetryRef.current?.applyRegrade??false) }}>Thử chốt lại</Button>]:[
            <Button
              key="no"
              disabled={isSaving}
              onClick={() => {
                if(pendingRubricToSave) executeSave(pendingRubricToSave, false)
              }}
            >
              Chỉ áp dụng bài sau
            </Button>,
            <Button
              key="yes"
              loading={isSaving}
              type="primary"
              onClick={() => {
                if(pendingRubricToSave) executeSave(pendingRubricToSave, true)
              }}
            >
              Chấm lại cả lớp
            </Button>,
          ]}
        >
          <Alert
            type="info"
            showIcon
            message="Barem chính thức đã thay đổi"
            description="Bạn có muốn hệ thống tự động chấm lại toàn bộ bài nộp theo Barem mới không?"
          />
        </Modal>
  </>
}
