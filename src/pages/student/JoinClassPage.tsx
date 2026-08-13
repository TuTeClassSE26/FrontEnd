import React from 'react';
import { Button, Result, Spin } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { JoinClassModal } from '../../features/student/studentoverview/components/JoinClassModal';
import { useJoinClassLink } from '../../features/student/studentoverview/hooks/useJoinClassLink';

export const JoinClassPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, feedback, initialInvitation, initialStep, previewJoin, confirmJoin, handleJoinResult } = useJoinClassLink();

  if (state === 'joining') {
    return (
      <div className="student-content-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <Spin size="large" tip={feedback} />
      </div>
    );
  }

  if (state !== 'confirming') {
    return (
      <div className="student-content-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <Result
          status={state === 'success' ? 'success' : state === 'pending' ? 'info' : 'error'}
          title={state === 'success'
            ? 'Tham gia lớp thành công'
            : state === 'pending'
              ? 'Đã gửi yêu cầu tham gia'
              : 'Không thể tham gia lớp'}
          subTitle={feedback}
          extra={(
            <Link to="/student/overview">
              <Button type="primary">Về tổng quan lớp</Button>
            </Link>
          )}
        />
      </div>
    );
  }

  return (
    <div className="student-content-shell" style={{ minHeight: '60vh' }}>
      <JoinClassModal
        open={Boolean(initialInvitation)}
        initialInvitation={initialInvitation}
        initialStep={initialStep}
        onClose={() => navigate('/student/overview', { replace: true })}
        onPreview={previewJoin}
        onJoin={confirmJoin}
        onJoinResult={(result) => {
          handleJoinResult(result);
        }}
        onGoToClass={(classId) => navigate(`/student/overview?classId=${encodeURIComponent(classId)}`, { replace: true })}
      />
    </div>
  );
};

export default JoinClassPage;
