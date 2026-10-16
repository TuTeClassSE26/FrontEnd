import { ExclamationCircleFilled, FileTextOutlined } from '@ant-design/icons'
import { Alert, Button, ConfigProvider, Modal, Radio } from 'antd'
import type { useAssignmentEditorFlow } from '../../../hooks/teacher/useAssignmentEditorFlow'

export function AssignmentEditorBatchControls({
  flow,
}: {
  flow: ReturnType<typeof useAssignmentEditorFlow>
}) {
  const {
    isBatchGenerating,
    batchModalOpen,
    setBatchModalOpen,
    batchMode,
    setBatchMode,
    batchSubmitting,
    isBatchSynchronizing,
    batchSyncError,
    retryBatchRefreshRef,
    draftFlow,
    activeQuestion,
    activeRecord,
    essayCount,
    missingRubricDrafts,
    selectedBatchDrafts,
    handleBatchGenerateRubrics,
  } = flow
  return (
    <>
      <ConfigProvider
        theme={{ token: { colorPrimary: '#0f766e', colorInfo: '#0f766e' } }}
      >
        <Modal
          open={batchModalOpen}
          centered
          width={480}
          title={
            <div style={{ textAlign: 'center', color: '#115e59' }}>
              <FileTextOutlined style={{ marginRight: 8 }} />
              Tạo Barem AI cho đề
            </div>
          }
          onCancel={() => setBatchModalOpen(false)}
          closable={!batchSubmitting}
          mask={{ closable: !batchSubmitting }}
          footer={
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Button
                type="primary"
                icon={<FileTextOutlined />}
                loading={batchSubmitting}
                disabled={
                  !selectedBatchDrafts.length ||
                  isBatchGenerating ||
                  isBatchSynchronizing
                }
                onClick={() => void handleBatchGenerateRubrics()}
                style={{ padding: '0 24px' }}
              >
                Bắt đầu
              </Button>
            </div>
          }
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              margin: '20px 0',
              padding: 16,
              borderRadius: 10,
              background: '#f0fdfa',
              border: '1px solid #99f6e4',
              textAlign: 'center',
              color: '#475569',
            }}
          >
            <div>
              <div>Câu tự luận</div>
              <strong style={{ color: '#334155', fontSize: 20 }}>
                {essayCount} câu
              </strong>
            </div>
            <div style={{ borderLeft: '1px solid #99f6e4' }}>
              <div>Sẽ tạo Barem</div>
              <strong style={{ color: '#0f766e', fontSize: 20 }}>
                {selectedBatchDrafts.length} câu
              </strong>
            </div>
          </div>
          <Radio.Group
            value={batchMode}
            disabled={batchSubmitting}
            onChange={(event) => setBatchMode(event.target.value)}
            style={{ display: 'grid', gap: 16 }}
          >
            <Radio
              value="missing"
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 10,
                border: `1px solid ${batchMode === 'missing' ? '#5eead4' : '#e2e8f0'}`,
                background: batchMode === 'missing' ? '#f0fdfa' : '#ffffff',
              }}
            >
              <strong>Câu chưa có Barem ({missingRubricDrafts.length})</strong>
            </Radio>
            <Radio
              value="all"
              style={{
                margin: 0,
                padding: 12,
                borderRadius: 10,
                border: `1px solid ${batchMode === 'all' ? '#5eead4' : '#e2e8f0'}`,
                background: batchMode === 'all' ? '#f0fdfa' : '#ffffff',
              }}
            >
              <strong>Tạo lại tất cả ({essayCount})</strong>
            </Radio>
          </Radio.Group>
          <p style={{ color: '#6b7280', fontSize: 13, marginTop: 16 }}>
            Câu tự luận tạm khóa khi AI xử lý.
          </p>
          {!selectedBatchDrafts.length && (
            <Alert
              type="info"
              showIcon
              icon={<ExclamationCircleFilled style={{ color: '#eab308' }} />}
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                color: '#475569',
              }}
              message="Tất cả câu tự luận đã có Barem. Tạo lại tất cả nếu cần."
            />
          )}
        </Modal>
      </ConfigProvider>
      {batchSyncError && (
        <Alert
          type="error"
          showIcon
          title="Không thể tải Barem mới. Nội dung hiện có được giữ lại."
          action={
            <Button
              disabled={isBatchSynchronizing}
              onClick={() => retryBatchRefreshRef.current?.()}
            >
              Thử tải lại
            </Button>
          }
        />
      )}
      {Object.keys(draftFlow.backendConflicts).length > 0 && (
        <Alert
          type="warning"
          showIcon
          title="Có Barem mới từ máy chủ. Các chỉnh sửa sau khi gửi yêu cầu AI được giữ lại."
          action={
            <Button
              disabled={Boolean(activeRecord?.saving)}
              onClick={() => {
                if (activeQuestion)
                  draftFlow.acceptBackendRubric(activeQuestion.questionId)
              }}
            >
              Dùng Barem máy chủ cho câu hiện tại
            </Button>
          }
        />
      )}
    </>
  )
}
