export interface StudentTodoDto {
  todoId?: string
  classId?: string
  title?: string | null
  isCompleted?: boolean
  dueAt?: string | null
  createdAt?: string
  updatedAt?: string | null
}

export interface StudentTodo {
  todoId: string
  classId: string
  title: string
  isCompleted: boolean
  dueAt: string | null
  createdAt: string
  updatedAt: string | null
}

export interface StudentTodoValues {
  title: string
  dueAt: string | null
}
