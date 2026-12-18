import { CheckOutlined, StarOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import type { useAssignmentEditorFlow } from '../../../hooks/teacher/useAssignmentEditorFlow'

interface BatchRubricButtonProps {
  flow: ReturnType<typeof useAssignmentEditorFlow>
}

/** Opens the batch "Tạo Barem AI" dialog and shows how many essays already have a barem. */
export function BatchRubricButton({ flow }: BatchRubricButtonProps) {
  const {
    essayCount,
    isAllRubricsCompleted,
    isBatchGenerating,
    isBatchSynchronizing,
    singleGenerating,
    missingRubricDrafts,
    batchProgress,
    batchTargetCount,
    completedRubricCount,
  } = flow
  if (essayCount <= 0) return null
  return (
    <Button
      type="dashed"
      size="small"
      icon={
        isAllRubricsCompleted ? (
          <CheckOutlined style={{ color: '#059669' }} />
        ) : (
          <StarOutlined style={{ color: '#6366f1' }} />
        )
      }
      loading={isBatchGenerating || isBatchSynchronizing}
      disabled={singleGenerating.size > 0}
      onClick={() => {
        flow.setBatchMode(missingRubricDrafts.length ? 'missing' : 'all')
        flow.setBatchModalOpen(true)
      }}
      className={`teacher-exam-import__batch-rubric-btn${isBatchGenerating ? ' is-generating' : ''}${isAllRubricsCompleted ? ' is-completed' : ''}`}
      title={
        isAllRubricsCompleted
          ? `Đã tạo Barem AI cho tất cả ${essayCount} câu tự luận. Click để tạo lại hàng loạt.`
          : `Tạo tự động Barem AI cho tất cả ${essayCount} câu tự luận trong đề`
      }
    >
      <span className="teacher-exam-import__batch-rubric-label">
        {isBatchSynchronizing ? (
          <span className="teacher-exam-import__batch-rubric-text">Đang đồng bộ Barem...</span>
        ) : isBatchGenerating ? (
          <>
            <span className="teacher-exam-import__batch-rubric-text">Đang tạo</span>{' '}
            <span className="teacher-exam-import__batch-rubric-count">{`(${batchProgress}/${batchTargetCount || essayCount})`}</span>
          </>
        ) : isAllRubricsCompleted ? (
          <>
            <span className="teacher-exam-import__batch-rubric-text">Đã tạo Barem</span>{' '}
            <span className="teacher-exam-import__batch-rubric-count">{`(${essayCount}/${essayCount})`}</span>
          </>
        ) : completedRubricCount > 0 ? (
          <>
            <span className="teacher-exam-import__batch-rubric-text">Đã tạo</span>{' '}
            <span className="teacher-exam-import__batch-rubric-count">{`${completedRubricCount}/${essayCount}`}</span>{' '}
            <span className="teacher-exam-import__batch-rubric-text">Barem</span>
          </>
        ) : (
          <>
            <span className="teacher-exam-import__batch-rubric-text">Tạo Barem AI</span>{' '}
            <span className="teacher-exam-import__batch-rubric-count">{`(${essayCount})`}</span>
          </>
        )}
      </span>
    </Button>
  )
}
