import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { studentTodoService } from '../services/studentTodoService';
import type { StudentClassTodo, StudentTodoController, StudentTodoFormValues } from '../types/student-todos.types';

const todoQueryKey = (classId: string) => ['student-overview', 'todos', classId] as const;

function shouldRetryTodoRequest(attempt: number, error: unknown) {
  const status = (error as { response?: { status?: number } }).response?.status;
  return status !== 401 && status !== 403 && status !== 404 && attempt < 1;
}

export function useStudentClassTodos(classId: string | null): StudentTodoController {
  const queryClient = useQueryClient();
  const todosQuery = useQuery({
    queryKey: classId ? todoQueryKey(classId) : ['student-overview', 'todos', 'none'],
    queryFn: () => studentTodoService.getTodos(classId!),
    enabled: classId !== null,
    retry: shouldRetryTodoRequest,
  });

  const invalidate = useCallback(async () => {
    if (classId) await queryClient.invalidateQueries({ queryKey: todoQueryKey(classId) });
  }, [classId, queryClient]);

  const createTodoMutation = useMutation({
    mutationFn: (values: StudentTodoFormValues) => studentTodoService.createTodo(classId!, values.title.trim(), values.dueAt),
    onSuccess: invalidate,
  });
  const updateTodoMutation = useMutation({
    mutationFn: ({ todo, values }: { todo: StudentClassTodo; values: StudentTodoFormValues }) =>
      studentTodoService.updateTodo(classId!, todo.todoId, values.title.trim(), todo.isCompleted, values.dueAt),
    onSuccess: invalidate,
  });
  const toggleTodoMutation = useMutation({
    mutationFn: (todo: StudentClassTodo) =>
      studentTodoService.updateTodo(classId!, todo.todoId, todo.title, !todo.isCompleted, todo.dueAt),
    onSuccess: invalidate,
  });
  const deleteTodoMutation = useMutation({
    mutationFn: (todoId: string) => studentTodoService.deleteTodo(classId!, todoId),
    onSuccess: invalidate,
  });

  const mutations = [createTodoMutation, updateTodoMutation, toggleTodoMutation, deleteTodoMutation];
  const mutationError = mutations.find((mutation) => mutation.error instanceof Error)?.error;

  return {
    todos: todosQuery.data ?? [],
    isLoading: todosQuery.isLoading,
    error: todosQuery.error instanceof Error ? todosQuery.error : null,
    mutationError: mutationError instanceof Error ? mutationError : null,
    isMutating: mutations.some((mutation) => mutation.isPending),
    retry: () => { void todosQuery.refetch(); },
    createTodo: async (values) => { await createTodoMutation.mutateAsync(values); },
    updateTodo: async (todo, values) => { await updateTodoMutation.mutateAsync({ todo, values }); },
    toggleTodo: async (todo) => { await toggleTodoMutation.mutateAsync(todo); },
    deleteTodo: async (todoId) => { await deleteTodoMutation.mutateAsync(todoId); },
  };
}
