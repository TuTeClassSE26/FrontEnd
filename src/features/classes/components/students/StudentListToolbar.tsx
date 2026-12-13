import { Button, Input, Select, Spin, Tooltip } from "antd";
import {
  AppstoreOutlined,
  SearchOutlined,
  SortAscendingOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import type {
  StudentListAcademicFilter,
  StudentListSort,
  StudentListStatusFilter,
} from "@/features/classes/types/classStudent.types";
import { academicLevels } from "@/features/classes/types/studentAssessment.types";
import { labelAcademicLevel } from "@/features/classes/utils/studentAssessmentPresentation";

const statusOptions: { value: StudentListStatusFilter; label: string }[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "Active", label: "Đang học" },
  { value: "Pending", label: "Chờ duyệt" },
  { value: "Left", label: "Đã rời lớp" },
  { value: "Removed", label: "Đã bị xóa" },
];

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

export type StudentListViewMode = "list" | "grid";

/**
 * Search, filters and view toggle. Kept as its own component and always mounted, so typing or
 * changing a filter never unmounts the input while the list reloads.
 */
export function StudentListToolbar({
  searchInput,
  status,
  academicLevel,
  sort,
  viewMode,
  isFetching,
  onSearchChange,
  onStatusChange,
  onAcademicLevelChange,
  onSortChange,
  onViewModeChange,
}: {
  searchInput: string;
  status: StudentListStatusFilter;
  academicLevel: StudentListAcademicFilter;
  sort: StudentListSort;
  viewMode: StudentListViewMode;
  isFetching: boolean;
  onSearchChange(value: string): void;
  onStatusChange(value: StudentListStatusFilter): void;
  onAcademicLevelChange(value: StudentListAcademicFilter): void;
  onSortChange(value: StudentListSort): void;
  onViewModeChange(value: StudentListViewMode): void;
}) {
  return (
    <div className="teacher-student-list__toolbar">
      <Input
        value={searchInput}
        onChange={(event) => onSearchChange(event.target.value)}
        prefix={<SearchOutlined />}
        placeholder="Tìm theo tên hoặc mã học viên..."
        allowClear
      />
      <Select aria-label="Lọc trạng thái" value={status} onChange={onStatusChange} options={statusOptions} />
      <Select
        aria-label="Lọc học lực"
        value={academicLevel}
        onChange={onAcademicLevelChange}
        options={academicLevelOptions}
      />
      <Select
        aria-label="Sắp xếp"
        prefix={<SortAscendingOutlined />}
        value={sort}
        onChange={onSortChange}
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
            onClick={() => onViewModeChange("list")}
          />
        </Tooltip>
        <Tooltip title="Thẻ">
          <Button
            type="text"
            aria-label="Hiển thị dạng thẻ"
            aria-pressed={viewMode === "grid"}
            className={viewMode === "grid" ? "is-active" : ""}
            icon={<AppstoreOutlined />}
            onClick={() => onViewModeChange("grid")}
          />
        </Tooltip>
      </div>
      {isFetching && <Spin size="small" />}
    </div>
  );
}
