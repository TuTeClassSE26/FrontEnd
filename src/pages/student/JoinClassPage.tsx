import React from 'react';
import { Button, Result, Spin } from 'antd';
import { Link } from 'react-router-dom';
import { useJoinClassLink } from '../../features/student/studentoverview/hooks/useJoinClassLink';

export const JoinClassPage: React.FC = () => {
  const { state, feedback } = useJoinClassLink();

  if (state === 'joining') {
    return (
      <div className="student-content-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <Spin size="large" tip={feedback} />
      </div>
    );
  }

  return (
    <div className="student-content-shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
      <Result
        status={state === 'success' ? 'success' : 'error'}
        title={state === 'success' ? 'Tham gia lớp thành công' : 'Không thể tham gia lớp'}
        subTitle={feedback}
        extra={(
          <Link to="/student/overview">
            <Button type="primary">Về tổng quan lớp</Button>
          </Link>
        )}
      />
    </div>
  );
};

export default JoinClassPage;
