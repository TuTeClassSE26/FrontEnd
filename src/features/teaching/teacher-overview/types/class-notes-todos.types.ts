import type {
  ClassNoteDto as GeneratedClassNoteDto,
  ClassTodoDto as GeneratedClassTodoDto,
  CreateClassNoteRequest as GeneratedCreateClassNoteRequest,
  CreateClassTodoRequest as GeneratedCreateClassTodoRequest,
  UpdateClassNoteRequest as GeneratedUpdateClassNoteRequest,
  UpdateClassTodoRequest as GeneratedUpdateClassTodoRequest,
} from '../../../../shared/api/generated/classes.schema';

export type ClassNoteDto = GeneratedClassNoteDto;
export type ClassTodoDto = GeneratedClassTodoDto;
export type CreateClassNoteRequestDto = GeneratedCreateClassNoteRequest;
export type UpdateClassNoteRequestDto = GeneratedUpdateClassNoteRequest;
export type CreateClassTodoRequestDto = GeneratedCreateClassTodoRequest;
export type UpdateClassTodoRequestDto = GeneratedUpdateClassTodoRequest;

export interface TeacherClassNote {
  noteId: string;
  classId: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface TeacherClassTodo {
  todoId: string;
  classId: string;
  title: string;
  isCompleted: boolean;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface TodoFormValues {
  title: string;
  dueAt: string | null;
}

export interface NoteFormValues {
  content: string;
}

export interface TeacherClassActivityController {
  todos: TeacherClassTodo[];
  notes: TeacherClassNote[];
  isLoading: boolean;
  error: Error | null;
  mutationError: Error | null;
  isMutating: boolean;
  retry: () => void;
  createTodo: (values: TodoFormValues) => Promise<void>;
  updateTodo: (todo: TeacherClassTodo, values: TodoFormValues) => Promise<void>;
  toggleTodo: (todo: TeacherClassTodo) => Promise<void>;
  deleteTodo: (todoId: string) => Promise<void>;
  createNote: (values: NoteFormValues) => Promise<void>;
  updateNote: (noteId: string, values: NoteFormValues) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;
}
