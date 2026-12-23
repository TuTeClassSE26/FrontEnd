import { CheckCircleOutlined, DeleteOutlined, EditOutlined, PlusOutlined, StarOutlined } from '@ant-design/icons'
import { Alert, Button, Input, Modal, Popconfirm } from 'antd'
import { useState } from 'react'
import type { StudentTodo, StudentTodoValues } from '../../types/studentTodo.types'

interface TodoController {
  todos: StudentTodo[]
  isLoading: boolean
  error: Error | null
  mutationError?: Error
  isMutating: boolean
  retry: () => unknown
  createTodo: (values: StudentTodoValues) => Promise<unknown>
  updateTodo: (todo: StudentTodo, values: StudentTodoValues) => Promise<unknown>
  toggleTodo: (todo: StudentTodo) => Promise<unknown>
  deleteTodo: (id: string) => Promise<unknown>
}

export function StudyPlanPanel({ controller }: { controller: TodoController }) {
  const [editing, setEditing] = useState<StudentTodo | null>(null)
  const [isFormOpen, setFormOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [dueAt, setDueAt] = useState('')
  const openForm = (todo?: StudentTodo) => {
    setEditing(todo ?? null)
    setTitle(todo?.title ?? '')
    setDueAt(todo?.dueAt ? todo.dueAt.slice(0, 16) : '')
    setFormOpen(true)
  }
  const submit = async () => {
    const values = { title: title.trim(), dueAt: dueAt ? new Date(dueAt).toISOString() : null }
    if (editing) await controller.updateTodo(editing, values)
    else await controller.createTodo(values)
    setFormOpen(false)
  }

  return (
    <article className="student-overview-panel">
      <header><h2><StarOutlined /> Kế hoạch học tập</h2><Button type="text" icon={<PlusOutlined />} onClick={() => openForm()}>Thêm</Button></header>
      {controller.isLoading && <p className="student-panel-state">Đang tải kế hoạch...</p>}
      {controller.error && <Alert type="error" showIcon message="Không thể tải kế hoạch" action={<Button size="small" onClick={() => void controller.retry()}>Thử lại</Button>} />}
      {controller.mutationError && <Alert type="error" showIcon message="Không thể cập nhật kế hoạch" />}
      {!controller.isLoading && !controller.error && controller.todos.length === 0 && <p className="student-panel-state">Chưa có việc cần làm. Hãy thêm kế hoạch cho lớp này.</p>}
      <ul className="student-todo-list">
        {controller.todos.map((todo) => (
          <li key={todo.todoId} className={todo.isCompleted ? 'is-completed' : ''}>
            <button type="button" className="student-todo-toggle" onClick={() => void controller.toggleTodo(todo)} disabled={controller.isMutating}><CheckCircleOutlined /></button>
            <div><strong>{todo.title}</strong>{todo.dueAt && <small>{new Date(todo.dueAt).toLocaleString('vi-VN')}</small>}</div>
            <Button type="text" icon={<EditOutlined />} aria-label="Sửa kế hoạch" onClick={() => openForm(todo)} />
            <Popconfirm placement="topRight" title="Xóa kế hoạch này?" onConfirm={() => controller.deleteTodo(todo.todoId)}><Button danger type="text" icon={<DeleteOutlined />} aria-label="Xóa kế hoạch" /></Popconfirm>
          </li>
        ))}
      </ul>
      <Modal centered open={isFormOpen} onCancel={() => setFormOpen(false)} title={editing ? 'Sửa kế hoạch' : 'Thêm kế hoạch'} okText="Lưu" cancelText="Hủy" confirmLoading={controller.isMutating} okButtonProps={{ disabled: !title.trim() }} onOk={() => void submit()}>
        <div className="student-todo-form"><label>Nội dung<Input value={title} onChange={(event) => setTitle(event.target.value)} /></label><label>Hạn hoàn thành<Input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} /></label></div>
      </Modal>
    </article>
  )
}
