import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const sourceRoot = join(root, 'src');

function filesUnder(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe('frontend architecture boundaries', () => {
  it('keeps route pages as composition-only modules', () => {
    const violations = filesUnder(join(sourceRoot, 'pages'))
      .filter((path) => /\.tsx?$/.test(path))
      .filter((path) => /features\/[^'"\n]+\/(?:hooks|services|types)|shared\/(?:api|hooks|services)/.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(violations).toEqual([]);
  });

  it('keeps endpoint literals in the domain registry', () => {
    const allowed = join(sourceRoot, 'shared', 'constants', 'endpoints');
    const violations = filesUnder(sourceRoot)
      .filter((path) => /\.tsx?$/.test(path) && !path.startsWith(allowed) && !path.includes(`${join('shared', 'api', 'generated')}`))
      .filter((path) => /['"`]\/api\//.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(violations).toEqual([]);
  });

  it('does not restore catch-all DTO/type files or empty scaffolds', () => {
    const forbidden = [
      'src/features/profile/dto.ts',
      'src/features/profile/types.ts',
      'src/features/auth/types/dto.ts',
      'src/features/classes/types.ts',
      'src/features/notifications/types.ts',
    ].filter((path) => existsSync(join(root, path)));
    const gitkeep = filesUnder(sourceRoot).filter((path) => path.endsWith('.gitkeep')).map((path) => relative(root, path));
    expect({ forbidden, gitkeep }).toEqual({ forbidden: [], gitkeep: [] });
  });
});
