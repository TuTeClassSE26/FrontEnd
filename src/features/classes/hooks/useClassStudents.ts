import { useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { message } from "antd";
import { useSearchParams } from "react-router-dom";
import { createLogger } from "@/services/logger";
import { useTeacherClasses } from "./useTeacherClasses";
import { useTeacherClassFilter } from "./useTeacherClassFilter";
import { pickDefaultTeacherClass } from "../utils/class.utils";
import { teacherStudentListApi } from "../api/classStudents.api";
import { useApproveJoinRequestMutation, useRejectJoinRequestMutation } from "./useClassApprovalsQueries";
import { studentListSorts } from "../types/classStudent.types";
import type {
  StudentListAcademicFilter,
  StudentListSort,
  StudentListStatusFilter,
  TeacherStudentListController,
  TeacherStudentRow,
} from "../types/classStudent.types";
import { academicLevels } from "../types/studentAssessment.types";

const logger = createLogger("TeacherStudentList");
const pageSize = 20;

function readPage(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

function readStatus(value: string | null): StudentListStatusFilter {
  return value === "Active" || value === "Pending" || value === "Left" || value === "Removed"
    ? value
    : "all";
}

function readAcademicLevel(value: string | null): StudentListAcademicFilter {
  return value === "None" || (academicLevels as readonly string[]).includes(value ?? "")
    ? (value as StudentListAcademicFilter)
    : "all";
}

function readSort(value: string | null): StudentListSort {
  return value && Object.hasOwn(studentListSorts, value)
    ? (value as StudentListSort)
    : "name-asc";
}

export function useClassStudents(): TeacherStudentListController {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const teacherClasses = useTeacherClasses();
  const classFilter = useTeacherClassFilter();
  const requestedClassId = searchParams.get("classId")?.trim() || null;
  const classes = useMemo(
    () => teacherClasses.data ?? [],
    [teacherClasses.data],
  );
  const selectedClass =
    classes.find((item) => item.classId === requestedClassId) ?? null;
  const status = readStatus(searchParams.get("status"));
  const academicLevel = readAcademicLevel(searchParams.get("level"));
  const sort = readSort(searchParams.get("sort"));
  const page = readPage(searchParams.get("page"));
  const urlQuery = searchParams.get("q") ?? "";
  const [searchInput, setSearchInputState] = useState(urlQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery);
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null,
  );
  const [studentDetailInitialTab, setStudentDetailInitialTab] = useState<
    'overview' | 'notes'
  >('overview');
  const requestedStudentId = searchParams.get("studentId")?.trim() || null;
  useEffect(() => {
    if (!requestedStudentId) return;
    setSelectedStudentId(requestedStudentId);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("studentId");
      return next;
    }, { replace: true });
  }, [requestedStudentId, setSearchParams]);

  const [targetStudentForChangeClass, setTargetStudentForChangeClass] =
    useState<TeacherStudentRow | null>(null);

  const [targetStudentForRemove, setTargetStudentForRemove] =
    useState<TeacherStudentRow | null>(null);

  // q in the URL is written by the debounce below; only adopt it when it changed from outside (back/forward).
  const lastWrittenQuery = useRef(urlQuery);
  useEffect(() => {
    if (urlQuery === lastWrittenQuery.current) return;
    lastWrittenQuery.current = urlQuery;
    setSearchInputState(urlQuery);
    setDebouncedQuery(urlQuery);
  }, [urlQuery]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedQuery(trimmed);
      if (trimmed === lastWrittenQuery.current) return;
      lastWrittenQuery.current = trimmed;
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        if (trimmed) next.set("q", trimmed);
        else next.delete("q");
        next.delete("page");
        return next;
      }, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, setSearchParams]);
  useEffect(() => {
    if (!teacherClasses.data || requestedClassId) return;
    const firstClassId = pickDefaultTeacherClass(classes)?.classId;
    if (!firstClassId) return;
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("classId", firstClassId);
      return next;
    }, { replace: true });
  }, [classes, requestedClassId, setSearchParams, teacherClasses.data]);
  useEffect(() => {
    if (!selectedStudentId) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedStudentId(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedStudentId]);
  useEffect(() => {
    if (!targetStudentForChangeClass) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTargetStudentForChangeClass(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [targetStudentForChangeClass]);
  useEffect(() => {
    if (!targetStudentForRemove) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTargetStudentForRemove(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [targetStudentForRemove]);

  const query = useQuery({
    queryKey: [
      "teacher-class-students",
      selectedClass?.classId,
      debouncedQuery,
      status,
      academicLevel,
      sort,
      page,
      pageSize,
    ],
    enabled: Boolean(selectedClass),
    // Keep the current rows on screen while a new search/filter loads instead of blanking the page.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === selectedClass?.classId
        ? keepPreviousData(previous)
        : undefined,
    retry: (attempt, error) => {
      const statusCode = (error as { status?: number }).status;
      return (
        statusCode !== 401 &&
        statusCode !== 403 &&
        statusCode !== 404 &&
        attempt < 1
      );
    },
    queryFn: () =>
      teacherStudentListApi.getStudents({
        classId: selectedClass!.classId,
        q: debouncedQuery || undefined,
        status: status === "all" ? undefined : status,
        academicLevel: academicLevel === "all" ? undefined : academicLevel,
        ...(sort === "name-asc" ? {} : studentListSorts[sort]),
        page,
        pageSize,
      }),
  });

  const detailQuery = useQuery({
    queryKey: [
      "teacher-class-student-detail",
      selectedClass?.classId,
      selectedStudentId,
    ],
    enabled: Boolean(selectedClass && selectedStudentId),
    retry: (attempt, error) => {
      const statusCode = (error as { status?: number }).status;
      return (
        statusCode !== 401 &&
        statusCode !== 403 &&
        statusCode !== 404 &&
        attempt < 1
      );
    },
    queryFn: () =>
      teacherStudentListApi.getStudentDetail(
        selectedClass!.classId,
        selectedStudentId!,
      ),
  });

  const changeClassMutation = useMutation({
    mutationFn: ({
      sourceClassId,
      studentId,
      targetClassId,
    }: {
      sourceClassId: string;
      studentId: string;
      targetClassId: string;
    }) =>
      teacherStudentListApi.changeClass(
        sourceClassId,
        studentId,
        targetClassId,
      ),
    onSuccess: (response, variables) => {
      const student = targetStudentForChangeClass;
      void queryClient.invalidateQueries({
        queryKey: ["teacher-class-students", variables.sourceClassId],
      });
      void queryClient.invalidateQueries({ queryKey: ["teacher-classes"] });
      message.success(
        `Đã đổi lớp thành công cho học viên ${student?.fullName ?? ""} sang ${response.targetClassName}.`,
      );
      setTargetStudentForChangeClass(null);
    },
  });

  const removeStudentMutation = useMutation({
    mutationFn: ({
      classId,
      studentId,
    }: {
      classId: string;
      studentId: string;
    }) => teacherStudentListApi.removeStudent(classId, studentId),
    onSuccess: (_response, variables) => {
      const student = targetStudentForRemove;
      void queryClient.invalidateQueries({
        queryKey: ["teacher-class-students", variables.classId],
      });
      void queryClient.invalidateQueries({ queryKey: ["teacher-classes"] });
      message.success(`Đã xóa học viên ${student?.fullName ?? ""} khỏi lớp.`);
      setTargetStudentForRemove(null);
    },
    onError: (error) =>
      message.error(
        error instanceof Error
          ? error.message
          : "Không thể xóa học sinh khỏi lớp.",
      ),
  });

  const updateParams = (changes: Record<string, string | undefined>) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      return next;
    }, { replace: true });
  };

  const changeStudentClass = async (targetClassId: string) => {
    if (!selectedClass || !targetStudentForChangeClass) return;
    try {
      await changeClassMutation.mutateAsync({
        sourceClassId: selectedClass.classId,
        studentId: targetStudentForChangeClass.studentId,
        targetClassId,
      });
    } catch {
      // Mutation state is exposed to the modal so the user can retry.
    }
  };

  const removeStudent = async (student: TeacherStudentRow) => {
    if (!selectedClass) return;
    try {
      await removeStudentMutation.mutateAsync({
        classId: selectedClass.classId,
        studentId: student.studentId,
      });
    } catch {
      // Mutation state is exposed to the confirmation modal.
    }
  };

  const approveMutation = useApproveJoinRequestMutation();
  const rejectMutation = useRejectJoinRequestMutation();
  const [processingPendingStudentIds, setProcessingPendingStudentIds] = useState<ReadonlySet<string>>(new Set());
  const resolvePendingStudent = async (student: TeacherStudentRow, approve: boolean) => {
    if (!selectedClass || processingPendingStudentIds.has(student.studentId)) return;
    const variables = { classId: selectedClass.classId, studentId: student.studentId };
    setProcessingPendingStudentIds((prev) => new Set(prev).add(student.studentId));
    try {
      if (approve) {
        await approveMutation.mutateAsync(variables);
        message.success(`Đã duyệt học sinh ${student.fullName} vào lớp.`);
      } else {
        await rejectMutation.mutateAsync(variables);
        message.info(`Đã từ chối yêu cầu tham gia của học sinh ${student.fullName}.`);
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Không thể xử lý yêu cầu tham gia.");
    } finally {
      void queryClient.invalidateQueries({ queryKey: ["teacher-class-students", selectedClass.classId] });
      setProcessingPendingStudentIds((prev) => {
        const next = new Set(prev);
        next.delete(student.studentId);
        return next;
      });
    }
  };

  return {
    classId: requestedClassId,
    isClassIdValid: Boolean(selectedClass),
    classes,
    selectedClass,
    isLoadingClasses: teacherClasses.isLoading,
    classesError:
      teacherClasses.error instanceof Error ? teacherClasses.error : null,
    classFilter,
    isClassDrawerOpen,
    searchInput,
    status,
    academicLevel,
    sort,
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error : null,
    selectedStudentId,
    studentDetailInitialTab,
    isStudentDetailOpen: Boolean(selectedStudentId),
    studentDetail: detailQuery.data,
    isStudentDetailLoading: detailQuery.isLoading,
    studentDetailError:
      detailQuery.error instanceof Error ? detailQuery.error : null,
    targetStudentForChangeClass,
    isChangeClassModalOpen: Boolean(targetStudentForChangeClass),
    isChangingClass: changeClassMutation.isPending,
    changeClassError:
      changeClassMutation.error instanceof Error
        ? changeClassMutation.error
        : null,
    targetStudentForRemove,
    isRemoveModalOpen: Boolean(targetStudentForRemove),
    isRemovingStudent: removeStudentMutation.isPending,
    removeStudentError:
      removeStudentMutation.error instanceof Error
        ? removeStudentMutation.error
        : null,
    setSearchInput: (value) => {
      setSearchInputState(value);
      logger.info("search.changed", {
        classId: requestedClassId,
        hasQuery: Boolean(value.trim()),
      });
    },
    setStatus: (value) => {
      updateParams({
        status: value === "all" ? undefined : value,
        page: undefined,
      });
      logger.info("status.changed", {
        classId: requestedClassId,
        status: value,
      });
    },
    setAcademicLevel: (value) => {
      updateParams({
        level: value === "all" ? undefined : value,
        page: undefined,
      });
      logger.info("academicLevel.changed", {
        classId: requestedClassId,
        academicLevel: value,
      });
    },
    setSort: (value) => {
      updateParams({
        sort: value === "name-asc" ? undefined : value,
        page: undefined,
      });
      logger.info("sort.changed", { classId: requestedClassId, sort: value });
    },
    setPage: (nextPage) =>
      updateParams({ page: nextPage === 1 ? undefined : String(nextPage) }),
    retry: () => {
      void query.refetch();
    },
    openClassDrawer: () => setIsClassDrawerOpen(true),
    closeClassDrawer: () => setIsClassDrawerOpen(false),
    selectClass: (classId) => {
      lastWrittenQuery.current = "";
      setSearchInputState("");
      setDebouncedQuery("");
      setSearchParams({ classId }, { replace: true });
      setIsClassDrawerOpen(false);
      setSelectedStudentId(null);
    },
    openStudentDetail: (studentId, initialTab = 'overview') => {
      // Học sinh chờ duyệt chưa có dữ liệu học tập để xem.
      if (query.data?.items.some((item) => item.studentId === studentId && item.enrollmentStatus === "Pending")) return;
      setStudentDetailInitialTab(initialTab);
      setSelectedStudentId(studentId);
    },
    closeStudentDetail: () => {
      setSelectedStudentId(null);
      setStudentDetailInitialTab('overview');
    },
    retryStudentDetail: () => {
      void detailQuery.refetch();
    },
    openChangeClassModal: (student) => {
      setSelectedStudentId(null);
      changeClassMutation.reset();
      setTargetStudentForChangeClass(student);
    },
    closeChangeClassModal: () => {
      setTargetStudentForChangeClass(null);
      changeClassMutation.reset();
    },
    changeStudentClass,
    openRemoveStudentModal: (student) => {
      setSelectedStudentId(null);
      removeStudentMutation.reset();
      setTargetStudentForRemove(student);
    },
    closeRemoveStudentModal: () => {
      setTargetStudentForRemove(null);
      removeStudentMutation.reset();
    },
    removeStudent,
    processingPendingStudentIds,
    approvePendingStudent: (student) => resolvePendingStudent(student, true),
    rejectPendingStudent: (student) => resolvePendingStudent(student, false),
  };
}
