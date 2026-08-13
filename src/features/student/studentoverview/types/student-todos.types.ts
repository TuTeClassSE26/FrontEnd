import type {
  ClassTodoDto as GeneratedClassTodoDto,
  CreateClassTodoRequest as GeneratedCreateClassTodoRequest,
  UpdateClassTodoRequest as GeneratedUpdateClassTodoRequest,
} from '../../../../shared/api/generated/classes.schema';

export type StudentClassTodoDto = GeneratedClassTodoDto;
export type CreateStudentClassTodoRequest = GeneratedCreateClassTodoRequest;
export type UpdateStudentClassTodoRequest = GeneratedUpdateClassTodoRequest;

export interface StudentClassTodo {
  todoId: string;
  classId: string;
  title: string;
  isCompleted: boolean;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface StudentTodoFormValues {
  title: string;
  dueAt: string | null;
}

export interface StudentTodoController {
  todos: StudentClassTodo[];
  isLoading: boolean;
  error: Error | null;
  mutationError: Error | null;
  isMutating: boolean;
  retry: () => void;
  createTodo: (values: StudentTodoFormValues) => Promise<void>;
  updateTodo: (todo: StudentClassTodo, values: StudentTodoFormValues) => Promise<void>;
  toggleTodo: (todo: StudentClassTodo) => Promise<void>;
  deleteTodo: (todoId: string) => Promise<void>;
}
