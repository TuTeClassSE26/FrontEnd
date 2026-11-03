import { useEffect, useState } from "react";
import {
  CalendarOutlined,
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { Button, Input, Modal, Tooltip } from "antd";
import { createLogger } from "@/services/logger";

const logger = createLogger("TeacherStudentDetail");

const CONTENT_LIMIT = 500;

interface StudentClassNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

const notes: StudentClassNote[] = [];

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
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const editingNote = notes.find((note) => note.id === editingId) ?? null;

  useEffect(() => {
    setMode("list");
    setEditingId(null);
    setPendingDelete(null);
    setTitle("");
    setContent("");
  }, [classId, studentId]);

  const openAdd = () => {
    setMode("add");
    setEditingId(null);
    setTitle("");
    setContent("");
    logger.info("notes.form.opened", { classId, studentId, mode: "add" });
  };

  const openEdit = (note: StudentClassNote) => {
    setMode("edit");
    setEditingId(note.id);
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

  return (
    <div className={`teacher-student-notes${mode === "list" ? "" : " has-form"}`}>
      <section className="teacher-student-notes__list" aria-label="Danh sách ghi chú">
        <header>
          <h3>
            <FileTextOutlined /> Ghi chú{" "}
            <Tooltip title="Chưa có dữ liệu">
              <span className="teacher-student-notes__dim">(—)</span>
            </Tooltip>
          </h3>
          <Tooltip title="Chưa có dữ liệu">
            <Input
              disabled
              prefix={<SearchOutlined />}
              placeholder="Tìm trong ghi chú..."
              aria-label="Tìm trong ghi chú"
            />
          </Tooltip>
          {mode !== "add" ? (
            <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>
              Thêm ghi chú
            </Button>
          ) : null}
        </header>
        {notes.length === 0 ? (
          <p className="teacher-student-notes__empty">Thêm ghi chú đầu tiên cho học sinh này.</p>
        ) : (
          <ul>
            {notes.map((note) => (
              <li key={note.id} className={note.id === editingNote?.id ? "is-selected" : ""}>
                <div>
                  <strong>{note.title}</strong>
                  <p>{note.content}</p>
                  <small>
                    <CalendarOutlined /> {note.createdAt}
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
        )}
      </section>

      {mode !== "list" ? (
        <form className="teacher-student-notes__form" onSubmit={(event) => event.preventDefault()}>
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
            <small>{content.length}/{CONTENT_LIMIT}</small>
          </label>
          <div className="teacher-student-notes__form-actions">
            <Button onClick={closeForm}>Hủy</Button>
            <Tooltip title="Chưa có dữ liệu">
              <span>
                <Button type="primary" disabled>
                  {mode === "edit" ? "Lưu thay đổi" : "Lưu ghi chú"}
                </Button>
              </span>
            </Tooltip>
          </div>
        </form>
      ) : null}

      <Modal
        open={Boolean(pendingDelete)}
        title="Xóa ghi chú"
        okText="Xóa"
        cancelText="Hủy"
        okButtonProps={{ danger: true, disabled: true }}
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
