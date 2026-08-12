import { useEffect, useRef, useState } from 'react';
import { message } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { studentOverviewService } from '../services/studentOverviewService';

type JoinClassLinkState = 'joining' | 'success' | 'error';

interface JoinClassLinkController {
  state: JoinClassLinkState;
  feedback: string;
}

export function useJoinClassLink(): JoinClassLinkController {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const hasSubmitted = useRef(false);
  const [state, setState] = useState<JoinClassLinkState>('joining');
  const [feedback, setFeedback] = useState('Đang xử lý lời mời vào lớp...');

  useEffect(() => {
    if (hasSubmitted.current) return;
    hasSubmitted.current = true;

    const token = searchParams.get('token')?.trim();
    if (!token) {
      setState('error');
      setFeedback('Link mời thiếu token. Vui lòng kiểm tra lại đường dẫn.');
      return;
    }

    void studentOverviewService.joinClassByCodeOrLink(token)
      .then((result) => {
        setState('success');
        setFeedback(`Đã tham gia lớp ${result.className}.`);
        message.success(`Đã tham gia lớp ${result.className}.`);
        window.setTimeout(() => {
          navigate(`/student/overview?classId=${encodeURIComponent(result.classId)}`, { replace: true });
        }, 900);
      })
      .catch((error: unknown) => {
        const errorMessage = error instanceof Error ? error.message : 'Không thể tham gia lớp học từ link mời.';
        setState('error');
        setFeedback(errorMessage);
      });
  }, [navigate, searchParams]);

  return { state, feedback };
}
