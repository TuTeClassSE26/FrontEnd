export type Purpose = 'review' | 'personal'
export type Tab = 'content' | 'schedule' | 'tasks'
export type Task = { id: number; title: string; topic: string; difficulty: string; method: string; source: string; done: boolean; ai: boolean }
export type Lesson = { id: number; week: number; chapter: string; title: string; sessions: number; selected: boolean; tasks: Task[] }
export type Draft = { purpose: Purpose; className: string; subject: string; period: string; scope: string; student: string; goal: string; weeks: number; start: string; audience: string; groupMembers: string[]; name: string; lessons: Lesson[]; reward: boolean }

