import { apiClient } from '@/services/api/apiClient'
import type { StudentTodo, StudentTodoDto, StudentTodoValues } from '../types/studentTodo.types'

const endpoint = (classId: string) => `/api/classes/${encodeURIComponent(classId)}/todos`
const itemEndpoint = (classId: string, todoId: string) => `${endpoint(classId)}/${encodeURIComponent(todoId)}`

function required(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Phản hồi máy chủ thiếu trường ${field}.`)
  return value.trim()
}

export function normalizeStudentTodo(dto: StudentTodoDto, index = 0): StudentTodo {
  if (typeof dto.isCompleted !== 'boolean') throw new Error(`Phản hồi máy chủ thiếu trường todos[${index}].isCompleted.`)
  return {
    todoId: required(dto.todoId, `todos[${index}].todoId`),
    classId: required(dto.classId, `todos[${index}].classId`),
    title: required(dto.title, `todos[${index}].title`),
    isCompleted: dto.isCompleted,
    dueAt: dto.dueAt ?? null,
    createdAt: required(dto.createdAt, `todos[${index}].createdAt`),
    updatedAt: dto.updatedAt ?? null,
  }
}

export async function getStudentTodos(classId: string) {
  const data = (await apiClient.get<StudentTodoDto[]>(endpoint(classId))).data
  if (!Array.isArray(data)) throw new Error('Phản hồi danh sách việc cần làm không hợp lệ.')
  return data.map(normalizeStudentTodo)
}

export async function createStudentTodo(classId: string, values: StudentTodoValues) {
  const dto = (await apiClient.post<StudentTodoDto>(endpoint(classId), { title: values.title.trim(), dueAt: values.dueAt })).data
  return normalizeStudentTodo(dto)
}

export async function updateStudentTodo(classId: string, todo: StudentTodo, values: StudentTodoValues, isCompleted = todo.isCompleted) {
  const dto = (await apiClient.put<StudentTodoDto>(itemEndpoint(classId, todo.todoId), { title: values.title.trim(), dueAt: values.dueAt, isCompleted })).data
  return normalizeStudentTodo(dto)
}

export async function deleteStudentTodo(classId: string, todoId: string) {
  await apiClient.delete(itemEndpoint(classId, todoId))
}
