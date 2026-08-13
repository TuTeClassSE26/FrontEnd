import React, { useState } from 'react';
import { CheckOutlined, DeleteOutlined, EditOutlined, PlusOutlined, StarOutlined } from '@ant-design/icons';
import { Button, Dropdown, Input, Modal, Spin } from 'antd';
import type { StudentClassTodo, StudentTodoController, StudentTodoFormValues } from '../types/student-todos.types';

interface StudyPlanPanelProps {
  todo: StudentTodoController;
}

function toDateTimeInput(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export const StudyPlanPanel: React.FC<StudyPlanPanelProps> = ({ todo }) => {
  const [editingTodo, setEditingTodo] = useState<StudentClassTodo | null | undefined>(undefined);
  const [values, setValues] = useState<StudentTodoFormValues>({ title: '', dueAt: null });
  const isDialogOpen = editingTodo !== undefined;

  const openCreate = () => {
    setValues({ title: '', dueAt: null });
    setEditingTodo(null);
  };
  const openEdit = (item: StudentClassTodo) => {
    setValues({ title: item.title, dueAt: item.dueAt });
    setEditingTodo(item);
  };
  const closeDialog = () => setEditingTodo(undefined);
  const confirmDelete = (item: StudentClassTodo) => {
    Modal.confirm({
      title: 'Xóa việc cần làm này?',
      okText: 'Xóa',
      okButtonProps: { danger: true },
      cancelText: 'Hủy',
      onOk: () => todo.deleteTodo(item.todoId),
    });
  };
  const save = async () => {
    if (!values.title.trim() || values.title.trim().length > 500) return;
    if (editingTodo) await todo.updateTodo(editingTodo, values);
    else await todo.createTodo(values);
    closeDialog();
  };

  return (
    <section className="student-panel student-plan-panel" aria-labelledby="student-plan-title">
      <header className="student-panel-head">
        <div className="student-panel-title">
          <span className="student-panel-icon b-green"><StarOutlined /></span>
          <h3 id="student-plan-title">Kế hoạch học tập</h3>
        </div>
        <div className="student-plan-actions">
          <span className="student-panel-more">Cá nhân</span>
          <button className="student-plan-add" type="button" aria-label="Thêm việc cần làm" onClick={openCreate}><PlusOutlined /></button>
        </div>
      </header>

      {todo.isLoading ? <div className="student-plan-state"><Spin size="small" /> Đang tải việc cần làm...</div>
        : todo.error ? <div className="student-plan-state is-error"><span>{todo.error.message}</span><Button size="small" onClick={todo.retry}>Thử lại</Button></div>
          : todo.todos.length === 0 ? <div className="student-plan-state">Chưa có việc cần làm. Hãy thêm kế hoạch cho lớp này.</div>
            : <div className="student-plan-list">
              {todo.todos.map((item) => <div className={`student-plan-item${item.isCompleted ? ' is-completed' : ''}`} key={item.todoId}>
                <button
                  className="student-plan-toggle"
                  type="button"
                  aria-label={`${item.isCompleted ? 'Đánh dấu chưa hoàn thành' : 'Đánh dấu hoàn thành'}: ${item.title}`}
                  disabled={todo.isMutating}
                  onClick={() => void todo.toggleTodo(item)}
                >{item.isCompleted ? <CheckOutlined /> : null}</button>
                <span>{item.title}</span>
                <Dropdown menu={{ items: [
                  { key: 'edit', icon: <EditOutlined />, label: 'Sửa', onClick: () => openEdit(item) },
                  { key: 'delete', danger: true, icon: <DeleteOutlined />, label: 'Xóa', onClick: () => confirmDelete(item) },
                ] }} trigger={['click']}>
                  <button className="student-plan-more" type="button" aria-label={`Thao tác: ${item.title}`}>•••</button>
                </Dropdown>
              </div>)}
            </div>}

      {todo.mutationError ? <p className="student-plan-error" role="alert">{todo.mutationError.message}</p> : null}
      <Modal title={editingTodo ? 'Sửa việc cần làm' : 'Thêm việc cần làm'} open={isDialogOpen} onCancel={closeDialog} onOk={() => void save()} confirmLoading={todo.isMutating} okText="Lưu" cancelText="Hủy" destroyOnHidden>
        <div className="student-todo-form">
          <label htmlFor="student-todo-title">Nội dung</label>
          <Input id="student-todo-title" value={values.title} maxLength={500} status={values.title.trim() ? undefined : 'error'} onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))} />
          <span className="student-todo-form__count" aria-live="polite">{values.title.length}/500</span>
          <label htmlFor="student-todo-due">Hạn hoàn thành</label>
          <input id="student-todo-due" type="datetime-local" value={toDateTimeInput(values.dueAt)} onChange={(event) => setValues((current) => ({ ...current, dueAt: event.target.value ? new Date(event.target.value).toISOString() : null }))} />
        </div>
      </Modal>
    </section>
  );
};
