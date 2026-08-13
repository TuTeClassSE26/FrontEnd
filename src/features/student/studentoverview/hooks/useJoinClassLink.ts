import { useCallback, useEffect, useState } from 'react';
import { message } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { studentOverviewService } from '../services/studentOverviewService';
import { isPendingEnrollmentStatus, type JoinClassPreviewDto, type JoinClassResponse } from '../types/models';

type JoinClassLinkState = 'confirming' | 'joining' | 'success' | 'pending' | 'error';

interface JoinClassLinkController {
  state: JoinClassLinkState;
  feedback: string;
  token: string;
  initialInvitation: string;
  initialStep: 'input' | 'preview';
  previewJoin: (invitation: string) => Promise<JoinClassPreviewDto>;
  confirmJoin: (invitation: string) => Promise<JoinClassResponse>;
  handleJoinResult: (result: JoinClassResponse) => void;
}

export function useJoinClassLink(): JoinClassLinkController {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [initialInvitation, setInitialInvitation] = useState('');
  const [initialStep, setInitialStep] = useState<'input' | 'preview'>('preview');
  const [state, setState] = useState<JoinClassLinkState>('confirming');
  const [feedback, setFeedback] = useState('Bạn có muốn tham gia lớp học bằng link mời này không?');

  useEffect(() => {
    const tokenParam = searchParams.get('token')?.trim() ?? '';
    const path = `${window.location.origin}/join-class?token=`;
    if (!tokenParam) {
      setToken('');
      setInitialInvitation(path);
      setInitialStep('input');
      setState('confirming');
      setFeedback('Link mời thiếu token. Vui lòng kiểm tra lại đường dẫn.');
      return;
    }

    setToken(tokenParam);
    setInitialInvitation(`${path}${encodeURIComponent(tokenParam)}`);
    setInitialStep('preview');
    setState('confirming');
    setFeedback('Bạn có muốn tham gia lớp học bằng link mời này không?');
  }, [searchParams]);

  const handleJoinResult = useCallback((result: JoinClassResponse) => {
    if (isPendingEnrollmentStatus(result.enrollmentStatus)) {
      const pendingMessage = 'Yêu cầu tham gia đã được gửi, chờ giáo viên duyệt.';
      setState('pending');
      setFeedback(pendingMessage);
      return;
    }

    setState('success');
    setFeedback(`Đã tham gia lớp ${result.className}.`);
    window.setTimeout(() => {
      navigate(`/student/overview?classId=${encodeURIComponent(result.classId)}`, { replace: true });
    }, 900);
  }, [navigate]);

  const previewJoin = useCallback((invitation: string) => (
    studentOverviewService.previewJoinClass(invitation)
  ), []);

  const confirmJoin = useCallback(async (invitation: string) => {
    if (!invitation || state === 'joining') {
      throw new Error('Link mời thiếu token. Vui lòng kiểm tra lại đường dẫn.');
    }
    setState('joining');
    setFeedback('Đang xử lý lời mời vào lớp...');

    try {
      return await studentOverviewService.joinClassByCodeOrLink(invitation);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Không thể tham gia lớp học từ link mời.';
      setState('error');
      setFeedback(errorMessage);
      message.error(errorMessage);
      throw error;
    }
  }, [state]);

  return { state, feedback, token, initialInvitation, initialStep, previewJoin, confirmJoin, handleJoinResult };
}
