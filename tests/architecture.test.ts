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

  it('does not restore retired root architecture folders', () => {
    const retired = ['src/contexts', 'src/pages', 'src/routes']
      .filter((path) => existsSync(join(root, path)))

    expect(retired).toEqual([])
  })
})
