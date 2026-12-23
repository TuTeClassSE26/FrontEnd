import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createStudentTodo, deleteStudentTodo, getStudentTodos, updateStudentTodo } from '../api/studentTodos.api'
import type { StudentTodo, StudentTodoValues } from '../types/studentTodo.types'

export function useStudentTodos(classId: string | null) {
  const queryClient = useQueryClient()
  const key = ['student', 'todos', classId] as const
  const query = useQuery({ queryKey: key, queryFn: () => getStudentTodos(classId!), enabled: Boolean(classId) })
  const invalidate = () => queryClient.invalidateQueries({ queryKey: key })
  const create = useMutation({ mutationFn: (values: StudentTodoValues) => createStudentTodo(classId!, values), onSuccess: invalidate })
  const update = useMutation({ mutationFn: ({ todo, values }: { todo: StudentTodo; values: StudentTodoValues }) => updateStudentTodo(classId!, todo, values), onSuccess: invalidate })
  const toggle = useMutation({ mutationFn: (todo: StudentTodo) => updateStudentTodo(classId!, todo, { title: todo.title, dueAt: todo.dueAt }, !todo.isCompleted), onSuccess: invalidate })
  const remove = useMutation({ mutationFn: (todoId: string) => deleteStudentTodo(classId!, todoId), onSuccess: invalidate })
  const mutations = [create, update, toggle, remove]
  return {
    todos: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error instanceof Error ? query.error : null,
    mutationError: mutations.find((item) => item.error instanceof Error)?.error as Error | undefined,
    isMutating: mutations.some((item) => item.isPending),
    retry: query.refetch,
    createTodo: create.mutateAsync,
    updateTodo: (todo: StudentTodo, values: StudentTodoValues) => update.mutateAsync({ todo, values }),
    toggleTodo: toggle.mutateAsync,
    deleteTodo: remove.mutateAsync,
  }
}
