export interface TextbookSeriesItem {
  textbookSeriesId: string
  code: string
  name: string
}

export interface CurriculumKnowledgeNode {
  nodeId: string
  name: string
  requirement: string | null
  sortOrder: number
}

export interface CurriculumLessonNode {
  nodeId: string
  name: string
  sortOrder: number
  knowledge: CurriculumKnowledgeNode[]
}

export interface CurriculumChapterNode {
  nodeId: string
  name: string
  sortOrder: number
  lessons: CurriculumLessonNode[]
}

export interface CurriculumTree {
  textbookSeriesId: string
  seriesName: string
  programLabel: string | null
  chapters: CurriculumChapterNode[]
}
