import { ArrowRightOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { Alert, Button, Radio } from 'antd'
import { RubricConfirmBody, RubricDialog } from '@/features/grading/rubric.contract'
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
    essayCount,
    missingRubricDrafts,
    selectedBatchDrafts,
    handleBatchGenerateRubrics,
    batchAnswerChecks,
  } = flow
  const [checkingAnswers, setCheckingAnswers] = useState(false)
  if (!batchModalOpen && checkingAnswers) setCheckingAnswers(false)
  return (
    <>
      {batchModalOpen && (
        <RubricDialog
          step={checkingAnswers ? 2 : 1}
          subtitle={checkingAnswers ? 'Xem lại trước khi tạo' : 'Chọn câu tự luận cần tạo'}
          onCancel={() => setBatchModalOpen(false)}
          closable={!batchSubmitting}
          mask={{ closable: !batchSubmitting }}
          footer={null}
        >
          {checkingAnswers ? (
            <RubricConfirmBody
              batch
              items={batchAnswerChecks}
              loading={batchSubmitting}
              onCancel={() => setCheckingAnswers(false)}
              onConfirm={() => void handleBatchGenerateRubrics()}
            />
          ) : (
            <>
            <Radio.Group
              className="rubric-dialog__options"
              value={batchMode}
              disabled={batchSubmitting}
              onChange={(event) => setBatchMode(event.target.value)}
            >
              <Radio value="missing">
                Câu chưa có barem ({missingRubricDrafts.length})
              </Radio>
              <Radio value="all">Tạo lại tất cả ({essayCount})</Radio>
            </Radio.Group>
            <p className="rubric-dialog__note">
              Câu tự luận tạm khóa khi AI xử lý.
              <br />
              {batchMode === 'missing'
                ? 'Chỉ tạo cho câu chưa có barem.'
                : 'Barem hiện có sẽ được thay thế.'}
            </p>
            {!selectedBatchDrafts.length && (
              <p className="rubric-dialog__note">
                Tất cả câu tự luận đã có Barem. Tạo lại tất cả nếu cần.
              </p>
            )}
            <div className="rubric-dialog__footer rubric-dialog__footer--end">
              <Button
                type="primary"
                icon={<ArrowRightOutlined />}
                iconPosition="end"
                disabled={
                  !selectedBatchDrafts.length ||
                  isBatchGenerating ||
                  isBatchSynchronizing
                }
                onClick={() => setCheckingAnswers(true)}
              >
                Tiếp tục
              </Button>
            </div>
            </>
          )}
        </RubricDialog>
      )}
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
    </>
  )
}
