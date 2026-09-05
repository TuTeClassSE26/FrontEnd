import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const sourceRoot = join(root, 'src')

function filesUnder(directory: string): string[] {
  if (!existsSync(directory)) return []
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name)
    return statSync(path).isDirectory() ? filesUnder(path) : [path]
  })
}

describe('refactored frontend architecture', () => {
  it('keeps the application entry chain in place', () => {
    const requiredFiles = [
      'src/main.tsx',
      'src/app/App.tsx',
      'src/app/providers/AppProviders.tsx',
      'src/app/router/index.tsx',
      'src/services/api/apiClient.ts',
    ]

    expect(requiredFiles.filter((path) => !existsSync(join(root, path)))).toEqual([])
  })

  it('keeps shared and services independent from feature internals', () => {
    const violations = [
      ...filesUnder(join(sourceRoot, 'shared')),
      ...filesUnder(join(sourceRoot, 'services')),
    ]
      .filter((path) => /\.tsx?$/.test(path))
      .filter((path) => !path.includes(join('shared', 'layouts')))
      .filter((path) => /from\s+['"]@\/features\//.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path))

    expect(violations).toEqual([])
  })

  it('keeps schedule business error codes inside the schedule feature', () => {
    const genericApiErrorMapper = readFileSync(
      join(sourceRoot, 'services/api/getApiErrorMessage.ts'),
      'utf8',
    )

    expect(genericApiErrorMapper).not.toContain('Schedule.Session.')
  })

  it('keeps schedules independent from profile and classes features', () => {
    const scheduleSources = filesUnder(join(sourceRoot, 'features', 'schedules'))
      .filter((path) => /\.tsx?$/.test(path))
      .map((path) => ({ path: relative(root, path), source: readFileSync(path, 'utf8') }))

    expect(scheduleSources.filter(({ source }) => /from\s+['"]@\/features\/(profile|classes)/.test(source))).toEqual([])
    expect(scheduleSources.filter(({ path }) => path.endsWith('useTeacherSchedules.ts'))).toEqual([])
  })

  it('keeps teacher schedule routes as thin adapters over one shared screen', () => {
    const teacherSchedulePage = readFileSync(
      join(sourceRoot, 'features/schedules/pages/TeacherSchedulePage.tsx'),
      'utf8',
    )
    const teacherClassSchedulePage = readFileSync(
      join(sourceRoot, 'features/schedules/pages/TeacherClassSchedulePage.tsx'),
      'utf8',
    )

    expect(teacherSchedulePage).toContain('TeacherScheduleScreen')
    expect(teacherClassSchedulePage).toContain('TeacherScheduleScreen')
    expect(teacherSchedulePage).not.toContain('getMyProfile')
    expect(teacherClassSchedulePage).not.toContain('getMyProfile')
  })

  it('shares the teacher class selector through the classes facade', () => {
    const classesFacade = readFileSync(join(sourceRoot, 'features/classes/index.ts'), 'utf8')
    const assignmentList = readFileSync(
      join(sourceRoot, 'features/assignments/components/teacher/list/TeacherAssignmentListScreen.tsx'),
      'utf8',
    )
    const studentList = readFileSync(
      join(sourceRoot, 'features/classes/components/students/TeacherStudentListScreen.tsx'),
      'utf8',
    )

    expect(classesFacade).toContain("export { TeacherClassSelector }")
    expect(classesFacade).toContain("export { useTeacherClassFilter }")
    expect(classesFacade).toContain("export { useCreateClassOptions }")
    expect(assignmentList).toContain("from '@/features/classes'")
    expect(assignmentList).not.toContain('@/features/classes/components/')
    expect(assignmentList).toContain('variant="push"')
    expect(studentList).toContain('has-left-drawer')
    expect(studentList).toContain('filter={flow.classFilter}')
  })

  it('does not restore retired root architecture folders', () => {
    const retired = ['src/contexts', 'src/pages', 'src/routes']
      .filter((path) => existsSync(join(root, path)))

    expect(retired).toEqual([])
  })
})
