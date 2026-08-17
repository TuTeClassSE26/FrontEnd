import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { useSearchParams } from 'react-router-dom';
import { createLogger } from '../../../../services/logger';
import { useTeacherClasses } from '../../teacher-classes/hooks/useTeacherClasses';
import { teacherStudentListService } from '../services/teacherStudentListService';
import type { StudentListStatusFilter, TeacherStudentListController, TeacherStudentRow } from '../types/student-list.types';

const logger = createLogger('TeacherStudentList');
const pageSize = 20;

function readPage(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

function readStatus(value: string | null): StudentListStatusFilter {
  return value === 'Active' || value === 'Left' || value === 'Removed' ? value : 'all';
}

export function useTeacherStudentList(): TeacherStudentListController {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const teacherClasses = useTeacherClasses();
  const requestedClassId = searchParams.get('classId')?.trim() || null;
  const classes = useMemo(() => teacherClasses.data ?? [], [teacherClasses.data]);
  const selectedClass = classes.find((item) => item.classId === requestedClassId) ?? null;
  const status = readStatus(searchParams.get('status'));
  const page = readPage(searchParams.get('page'));
  const urlQuery = searchParams.get('q') ?? '';
  const [searchInput, setSearchInputState] = useState(urlQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery);
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const [targetStudentForChangeClass, setTargetStudentForChangeClass] = useState<TeacherStudentRow | null>(null);
  const [isChangingClass, setIsChangingClass] = useState(false);
  const [changeClassError, setChangeClassError] = useState<Error | null>(null);

  const [targetStudentForRemove, setTargetStudentForRemove] = useState<TeacherStudentRow | null>(null);
  const [isRemovingStudent, setIsRemovingStudent] = useState(false);
  const [removeStudentError, setRemoveStudentError] = useState<Error | null>(null);

  useEffect(() => { setSearchInputState(urlQuery); }, [urlQuery]);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);
  useEffect(() => {
    if (!classes.length || requestedClassId) return;
    setSearchParams({ classId: classes[0].classId }, { replace: true });
  }, [classes, requestedClassId, setSearchParams]);
  useEffect(() => {
    if (!isClassDrawerOpen) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setIsClassDrawerOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isClassDrawerOpen]);
  useEffect(() => {
    if (!selectedStudentId) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelectedStudentId(null); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedStudentId]);
  useEffect(() => {
    if (!targetStudentForChangeClass) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setTargetStudentForChangeClass(null); setChangeClassError(null); } };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [targetStudentForChangeClass]);
  useEffect(() => {
    if (!targetStudentForRemove) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setTargetStudentForRemove(null); setRemoveStudentError(null); } };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [targetStudentForRemove]);

  const query = useQuery({
    queryKey: ['teacher-class-students', selectedClass?.classId, debouncedQuery, status, page, pageSize],
    enabled: Boolean(selectedClass),
    retry: (attempt, error) => {
      const statusCode = (error as { status?: number }).status;
      return statusCode !== 401 && statusCode !== 403 && statusCode !== 404 && attempt < 1;
    },
    queryFn: () => teacherStudentListService.getStudents({
      classId: selectedClass!.classId, q: debouncedQuery || undefined, status: status === 'all' ? undefined : status, page, pageSize,
    }),
  });

  const detailQuery = useQuery({
    queryKey: ['teacher-class-student-detail', selectedClass?.classId, selectedStudentId],
    enabled: Boolean(selectedClass && selectedStudentId),
    retry: (attempt, error) => {
      const statusCode = (error as { status?: number }).status;
      return statusCode !== 401 && statusCode !== 403 && statusCode !== 404 && attempt < 1;
    },
    queryFn: () => teacherStudentListService.getStudentDetail(selectedClass!.classId, selectedStudentId!),
  });

  const updateParams = (changes: Record<string, string | undefined>) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); });
      return next;
    });
  };

  const changeStudentClass = async (targetClassId: string) => {
    if (!selectedClass || !targetStudentForChangeClass) return;
    setIsChangingClass(true);
    setChangeClassError(null);
    try {
      const res = await teacherStudentListService.changeClass(
        selectedClass.classId,
        targetStudentForChangeClass.studentId,
        targetClassId
      );
      void queryClient.invalidateQueries({ queryKey: ['teacher-class-students'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-classes'] });
      message.success(`Đã đổi lớp thành công cho học viên ${targetStudentForChangeClass.fullName} sang ${res.targetClassName}.`);
      setTargetStudentForChangeClass(null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Không thể đổi lớp cho học viên.');
      setChangeClassError(error);
    } finally {
      setIsChangingClass(false);
    }
  };

  const removeStudent = async (student: TeacherStudentRow) => {
    if (!selectedClass) return;
    setIsRemovingStudent(true);
    setRemoveStudentError(null);
    try {
      await teacherStudentListService.removeStudent(selectedClass.classId, student.studentId);
      void queryClient.invalidateQueries({ queryKey: ['teacher-class-students'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-classes'] });
      message.success(`Đã xóa học viên ${student.fullName} khỏi lớp.`);
      setTargetStudentForRemove(null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Không thể xóa học sinh khỏi lớp.');
      setRemoveStudentError(error);
      message.error(error.message);
    } finally {
      setIsRemovingStudent(false);
    }
  };

  return {
    classId: requestedClassId,
    isClassIdValid: Boolean(selectedClass),
    classes,
    selectedClass,
    isLoadingClasses: teacherClasses.isLoading,
    classesError: teacherClasses.error instanceof Error ? teacherClasses.error : null,
    isClassDrawerOpen,
    searchInput,
    status,
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error : null,
    selectedStudentId,
    isStudentDetailOpen: Boolean(selectedStudentId),
    studentDetail: detailQuery.data,
    isStudentDetailLoading: detailQuery.isLoading,
    studentDetailError: detailQuery.error instanceof Error ? detailQuery.error : null,
    targetStudentForChangeClass,
    isChangeClassModalOpen: Boolean(targetStudentForChangeClass),
    isChangingClass,
    changeClassError,
    targetStudentForRemove,
    isRemoveModalOpen: Boolean(targetStudentForRemove),
    isRemovingStudent,
    removeStudentError,
    setSearchInput: (value) => { setSearchInputState(value); updateParams({ q: value.trim() || undefined, page: undefined }); logger.info('search.changed', { classId: requestedClassId, hasQuery: Boolean(value.trim()) }); },
    setStatus: (value) => { updateParams({ status: value === 'all' ? undefined : value, page: undefined }); logger.info('status.changed', { classId: requestedClassId, status: value }); },
    setPage: (nextPage) => updateParams({ page: nextPage === 1 ? undefined : String(nextPage) }),
    retry: () => { void query.refetch(); },
    openClassDrawer: () => setIsClassDrawerOpen(true),
    closeClassDrawer: () => setIsClassDrawerOpen(false),
    selectClass: (classId) => { setSearchParams({ classId }, { replace: true }); setIsClassDrawerOpen(false); setSelectedStudentId(null); },
    openStudentDetail: (studentId) => setSelectedStudentId(studentId),
    closeStudentDetail: () => setSelectedStudentId(null),
    retryStudentDetail: () => { void detailQuery.refetch(); },
    openChangeClassModal: (student) => { setSelectedStudentId(null); setTargetStudentForChangeClass(student); setChangeClassError(null); },
    closeChangeClassModal: () => { setTargetStudentForChangeClass(null); setChangeClassError(null); },
    changeStudentClass,
    openRemoveStudentModal: (student) => { setSelectedStudentId(null); setTargetStudentForRemove(student); setRemoveStudentError(null); },
    closeRemoveStudentModal: () => { setTargetStudentForRemove(null); setRemoveStudentError(null); },
    removeStudent,
  };
}
