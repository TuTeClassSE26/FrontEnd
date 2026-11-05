import { useEffect, useMemo, useState } from "react";
import {
  CalendarOutlined,
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { Alert, Button, Input, Modal, Spin, message } from "antd";
import {
  useStudentClassNotes,
  useStudentClassNotesMutations,
} from "@/features/classes/hooks/useStudentAssessment";
import type { StudentClassNote } from "@/features/classes/types/studentAssessment.types";
import { formatAssessmentDate } from "@/features/classes/utils/studentAssessmentPresentation";
import { createLogger } from "@/services/logger";

const logger = createLogger("TeacherStudentDetail");

const CONTENT_LIMIT = 500;

export function StudentNotesTab({
  classId,
  studentId,
}: {
  classId: string;
  studentId: string;
}) {
  const [mode, setMode] = useState<"list" | "add" | "edit">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StudentClassNote | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const notesQuery = useStudentClassNotes(classId, studentId, debouncedQuery);
  const { createMutation, updateMutation, deleteMutation } =
    useStudentClassNotesMutations(classId, studentId);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setMode("list");
    setEditingId(null);
    setPendingDelete(null);
    setSearchInput("");
    setDebouncedQuery("");
    setTitle("");
    setContent("");
  }, [classId, studentId]);

  const notes = notesQuery.data ?? [];
  const editingNote = useMemo(
    () => notes.find((note) => note.noteId === editingId) ?? null,
    [editingId, notes],
  );

  const canSave =
    title.trim().length > 0 &&
    content.trim().length > 0 &&
    !createMutation.isPending &&
    !updateMutation.isPending;

  const openAdd = () => {
    setMode("add");
    setEditingId(null);
    setTitle("");
    setContent("");
    logger.info("notes.form.opened", { classId, studentId, mode: "add" });
  };

  const openEdit = (note: StudentClassNote) => {
    setMode("edit");
    setEditingId(note.noteId);
    setTitle(note.title);
    setContent(note.content);
  };

  const closeForm = () => {
    setMode("list");
    setEditingId(null);
    setTitle("");
    setContent("");
    logger.info("notes.form.closed", { classId, studentId });
  };

  const saveNote = async () => {
    const payload = { title: title.trim(), content: content.trim() };
    try {
      if (mode === "edit" && editingId) {
        await updateMutation.mutateAsync({ noteId: editingId, input: payload });
        message.success("Đã cập nhật ghi chú.");
      } else {
        await createMutation.mutateAsync(payload);
        message.success("Đã lưu ghi chú.");
      }
      closeForm();
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Không thể lưu ghi chú.");
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteMutation.mutateAsync(pendingDelete.noteId);
      message.success("Đã xóa ghi chú.");
      if (editingId === pendingDelete.noteId) closeForm();
      setPendingDelete(null);
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Không thể xóa ghi chú.");
    }
  };

  return (
    <div className={`teacher-student-notes${mode === "list" ? "" : " has-form"}`}>
      <section className="teacher-student-notes__list" aria-label="Danh sách ghi chú">
        <header>
          <h3>
            <FileTextOutlined /> Ghi chú{" "}
            <span className="teacher-student-notes__count">({notes.length})</span>
          </h3>
          <Input
            value={searchInput}
            prefix={<SearchOutlined />}
            placeholder="Tìm trong ghi chú..."
            aria-label="Tìm trong ghi chú"
            onChange={(event) => setSearchInput(event.target.value)}
            allowClear
          />
          {mode !== "add" ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
              Thêm ghi chú
            </Button>
          ) : null}
        </header>

        {notesQuery.isLoading ? (
          <div className="teacher-student-notes__empty">
            <Spin />
          </div>
        ) : null}

        {notesQuery.error instanceof Error ? (
          <Alert
            type="error"
            showIcon
            message={notesQuery.error.message}
            action={
              <Button size="small" onClick={() => notesQuery.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : null}

        {!notesQuery.isLoading && !notesQuery.error && notes.length === 0 ? (
          <p className="teacher-student-notes__empty">Thêm ghi chú đầu tiên cho học sinh này.</p>
        ) : null}

        {!notesQuery.isLoading && notes.length > 0 ? (
          <ul>
            {notes.map((note) => (
              <li key={note.noteId} className={note.noteId === editingNote?.noteId ? "is-selected" : ""}>
                <div>
                  <strong>{note.title}</strong>
                  <p>{note.content}</p>
                  <small>
                    <CalendarOutlined /> {formatAssessmentDate(note.createdAt)}
                  </small>
                </div>
                <Button
                  type="text"
                  aria-label={`Sửa ghi chú ${note.title}`}
                  icon={<EditOutlined />}
                  onClick={() => openEdit(note)}
                />
                <Button
                  type="text"
                  danger
                  aria-label={`Xóa ghi chú ${note.title}`}
                  icon={<DeleteOutlined />}
                  onClick={() => setPendingDelete(note)}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {mode !== "list" ? (
        <form
          className="teacher-student-notes__form"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSave) void saveNote();
          }}
        >
          <h3>{mode === "edit" ? "Chỉnh sửa ghi chú" : "Thêm ghi chú"}</h3>
          <label>
            Tiêu đề <span>*</span>
            <Input
              value={title}
              maxLength={120}
              placeholder="Nhập tiêu đề ngắn (ví dụ: Cần chú ý cách trình bày bài)"
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label>
            Nội dung <span>*</span>
            <Input.TextArea
              value={content}
              maxLength={CONTENT_LIMIT}
              rows={5}
              placeholder="Nhập nhận xét, quan sát hoặc lưu ý về học sinh..."
              onChange={(event) => setContent(event.target.value)}
            />
            <small>
              {content.length}/{CONTENT_LIMIT}
            </small>
          </label>
          <div className="teacher-student-notes__form-actions">
            <Button onClick={closeForm}>Hủy</Button>
            <Button type="primary" htmlType="submit" loading={createMutation.isPending || updateMutation.isPending} disabled={!canSave}>
              {mode === "edit" ? "Lưu thay đổi" : "Lưu ghi chú"}
            </Button>
          </div>
        </form>
      ) : null}

      <Modal
        open={Boolean(pendingDelete)}
        title="Xóa ghi chú"
        okText="Xóa"
        cancelText="Hủy"
        okButtonProps={{ danger: true, loading: deleteMutation.isPending }}
        onOk={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      >
        <p>
          Bạn có chắc chắn muốn xóa ghi chú{" "}
          <strong>{pendingDelete?.title}</strong> của học sinh này?
        </p>
      </Modal>
    </div>
  );
}
