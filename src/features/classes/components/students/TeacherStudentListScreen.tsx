import {
  Alert,
  Button,
  Input,
  Modal,
  Pagination,
  Select,
  Spin,
  Tooltip,
} from "antd";
import {
  AppstoreOutlined,
  CommentOutlined,
  SearchOutlined,
  SortAscendingOutlined,
  TeamOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { useState } from "react";
import { TuitionDatesModal } from "@/features/tuition";
import { Link } from "react-router-dom";
import { TeacherClassSelector } from "@/features/classes/components/overview/TeacherClassSelector";
import { TeacherStudentDetailModal } from "./TeacherStudentDetailModal";
import { ChangeStudentClassModal } from "./ChangeStudentClassModal";
import { StudentCard } from "./StudentCard";
import { StudentTable } from "./StudentTable";
import { useClassReview } from "@/features/classes/hooks/useStudentAssessment";
import type {
  StudentListAcademicFilter,
  StudentListSort,
  TeacherStudentListController,
} from "@/features/classes/types/classStudent.types";
import { academicLevels } from "@/features/classes/types/studentAssessment.types";
import { labelAcademicLevel } from "@/features/classes/utils/studentAssessmentPresentation";
import "./teacherStudentList.css";

const academicLevelOptions: { value: StudentListAcademicFilter; label: string }[] = [
  { value: "all", label: "Tất cả học lực" },
  ...academicLevels.map((level) => ({ value: level, label: labelAcademicLevel(level) })),
  { value: "None", label: "Chưa có điểm" },
];

const sortOptions: { value: StudentListSort; label: string }[] = [
  { value: "name-asc", label: "Tên A → Z" },
  { value: "name-desc", label: "Tên Z → A" },
  { value: "score-desc", label: "Điểm TB cao → thấp" },
  { value: "score-asc", label: "Điểm TB thấp → cao" },
  { value: "joined-desc", label: "Mới vào lớp" },
];

export function TeacherStudentListScreen({
  flow,
}: {
  flow: TeacherStudentListController;
}) {
  const [tuitionStudent, setTuitionStudent] = useState<{ studentId: string; studentName: string } | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const classReview = useClassReview(flow.classId || undefined);
  if (flow.isLoadingClasses)
    return (
      <main className="teacher-student-list teacher-student-list--state">
        <Spin size="large" />
      </main>
    );
  if (flow.classesError)
    return (
      <main className="teacher-student-list teacher-student-list--state">
        <Alert type="error" message="Không thể tải danh sách lớp." />
      </main>
    );
  if (!flow.classes.length) {
    return (
      <main className="teacher-student-list teacher-student-list--state">
        <TeamOutlined />
        <h1>Chưa có lớp học</h1>
        <p>Hãy tạo lớp đầu tiên để quản lý học viên.</p>
        <Link to="/classes/new">Tạo lớp</Link>
      </main>
    );
  }
  if (!flow.classId || !flow.isClassIdValid || !flow.selectedClass) {
    return (
      <main className="teacher-student-list teacher-student-list--state">
        <TeamOutlined />
        <h1>Lớp đã chọn không khả dụng</h1>
        <p>Lớp này không thuộc danh sách lớp của bạn hoặc không còn tồn tại.</p>
        <Link to="/classes">Về trang tổng quan</Link>
      </main>
    );
  }

  const data = flow.data;
  const totalPages = data
    ? Math.max(1, Math.ceil(data.totalCount / data.pageSize))
    : 1;
  const isAccessError =
    flow.error &&
    "status" in flow.error &&
    (flow.error.status === 403 || flow.error.status === 404);

  return (
    <main className={`teacher-student-list${flow.isClassDrawerOpen ? " has-left-drawer" : ""}`} aria-label="Danh sách học viên lớp">
      <header className="teacher-student-list__header">
        <div>
          <div>
            <TeacherClassSelector
              heading="Học viên lớp"
              subtitle="Quản lý danh sách học viên của lớp, theo dõi trạng thái tham gia và tiến độ."
              selectedClass={flow.selectedClass}
              classes={flow.classes}
              filter={flow.classFilter}
              variant="push"
              isOpen={flow.isClassDrawerOpen}
              onOpen={flow.openClassDrawer}
              onClose={flow.closeClassDrawer}
              onSelect={flow.selectClass}
            />
          </div>
        </div>
        <div className="teacher-student-list__header-actions">
          <Tooltip title="Nhận xét AI cho học sinh có dữ liệu mới. Không có gì mới thì không tạo lại.">
            <Button
              type="primary"
              icon={<CommentOutlined />}
              loading={classReview.isPending}
              onClick={() => classReview.mutate()}
            >
              Nhận xét cả lớp
            </Button>
          </Tooltip>
        </div>
      </header>

      {flow.isLoading ? (
        <div className="teacher-student-list__loading">
          <Spin size="large" />
        </div>
      ) : null}
      {flow.error ? (
        <Alert
          type="error"
          showIcon
          message={flow.error.message}
          action={
            !isAccessError && (
              <Button size="small" onClick={flow.retry}>
                Thử lại
              </Button>
            )
          }
        />
      ) : null}

      {data ? (
        <>
          <section className="teacher-student-list__card">
            <div className="teacher-student-list__toolbar">
              <Input
                value={flow.searchInput}
                onChange={(event) => flow.setSearchInput(event.target.value)}
                prefix={<SearchOutlined />}
                placeholder="Tìm theo tên hoặc mã học viên..."
                allowClear
              />
              <Select
                aria-label="Lọc trạng thái"
                value={flow.status}
                onChange={flow.setStatus}
                options={[
                  { value: "all", label: "Tất cả trạng thái" },
                  { value: "Active", label: "Đang học" },
                  { value: "Left", label: "Đã rời lớp" },
                  { value: "Removed", label: "Đã bị xóa" },
                ]}
              />
              <Select
                aria-label="Lọc học lực"
                value={flow.academicLevel}
                onChange={flow.setAcademicLevel}
                options={academicLevelOptions}
              />
              <Select
                aria-label="Sắp xếp"
                prefix={<SortAscendingOutlined />}
                value={flow.sort}
                onChange={flow.setSort}
                options={sortOptions}
              />
              <div
                className="teacher-student-list__view-toggle"
                role="group"
                aria-label="Chế độ xem danh sách học viên"
              >
                <Tooltip title="Danh sách">
                  <Button
                    type="text"
                    aria-label="Hiển thị dạng danh sách"
                    aria-pressed={viewMode === "list"}
                    className={viewMode === "list" ? "is-active" : ""}
                    icon={<UnorderedListOutlined />}
                    onClick={() => setViewMode("list")}
                  />
                </Tooltip>
                <Tooltip title="Thẻ">
                  <Button
                    type="text"
                    aria-label="Hiển thị dạng thẻ"
                    aria-pressed={viewMode === "grid"}
                    className={viewMode === "grid" ? "is-active" : ""}
                    icon={<AppstoreOutlined />}
                    onClick={() => setViewMode("grid")}
                  />
                </Tooltip>
              </div>
              {flow.isFetching && <Spin size="small" />}
            </div>
            {viewMode === "list" ? (
              <StudentTable
                students={data.items}
                onOpen={flow.openStudentDetail}
                onOpenNotes={(studentId) => flow.openStudentDetail(studentId, "notes")}
                onOpenChangeClass={flow.openChangeClassModal}
                onOpenRemoveStudent={flow.openRemoveStudentModal}
                onOpenTuitionDates={student => setTuitionStudent({ studentId: student.studentId, studentName: student.fullName })}
              />
            ) : (
              <div
                className="teacher-student-list__grid"
                role="region"
                aria-label="Danh sách học viên dạng thẻ"
              >
                {data.items.map((student) => (
                  <StudentCard
                    key={student.studentId}
                    student={student}
                    onOpen={flow.openStudentDetail}
                    onOpenNotes={(studentId) => flow.openStudentDetail(studentId, "notes")}
                    onOpenChangeClass={flow.openChangeClassModal}
                    onOpenRemoveStudent={flow.openRemoveStudentModal}
                onOpenTuitionDates={student => setTuitionStudent({ studentId: student.studentId, studentName: student.fullName })}
                  />
                ))}
                {data.items.length === 0 && (
                  <div className="teacher-student-list__empty">
                    Không có học viên phù hợp với bộ lọc hiện tại.
                  </div>
                )}
              </div>
            )}
            <footer className="teacher-student-list__pagination">
              <span>{data.totalCount} kết quả</span>
              <Pagination
                current={data.page}
                total={data.totalCount}
                pageSize={data.pageSize}
                showSizeChanger={false}
                onChange={flow.setPage}
                disabled={totalPages === 1}
              />
            </footer>
          </section>
        </>
      ) : null}
      <TuitionDatesModal classId={flow.classId} student={tuitionStudent} onClose={() => setTuitionStudent(null)} />
      {flow.isStudentDetailOpen ? (
        <TeacherStudentDetailModal
          detail={flow.studentDetail}
          isLoading={flow.isStudentDetailLoading}
          error={flow.studentDetailError}
          initialTab={flow.studentDetailInitialTab}
          attendanceCounts={
            data?.items.find((student) => student.studentId === flow.selectedStudentId)
              ?.metrics.attendanceCounts ?? null
          }
          onClose={flow.closeStudentDetail}
          onRetry={flow.retryStudentDetail}
        />
      ) : null}
      {flow.targetStudentForChangeClass && flow.selectedClass ? (
        <ChangeStudentClassModal
          student={flow.targetStudentForChangeClass}
          currentClassId={flow.selectedClass.classId}
          currentClassName={flow.selectedClass.className}
          classes={flow.classes}
          isSubmitting={flow.isChangingClass}
          error={flow.changeClassError}
          onClose={flow.closeChangeClassModal}
          onSubmit={flow.changeStudentClass}
        />
      ) : null}

      {flow.targetStudentForRemove ? (
        <Modal
          open={flow.isRemoveModalOpen}
          title="Xóa học sinh khỏi lớp"
          okText="Xóa học sinh"
          cancelText="Hủy"
          centered
          width={500}
          okButtonProps={{ danger: true, loading: flow.isRemovingStudent }}
          onOk={() => flow.removeStudent(flow.targetStudentForRemove!)}
          onCancel={flow.closeRemoveStudentModal}
        >
          <p className="teacher-student-list__remove-copy">
            Bạn có chắc chắn muốn xóa học sinh{" "}
            <strong>{flow.targetStudentForRemove.fullName}</strong> khỏi lớp học
            này không?
          </p>
        </Modal>
      ) : null}
    </main>
  );
}
