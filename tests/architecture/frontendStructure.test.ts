import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const sourceRoot = join(root, 'src');
const featuresRoot = join(sourceRoot, 'features');

function filesUnder(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe('frontend architecture boundaries', () => {
  it('allows pages to compose feature hooks and components without touching transport or DTOs', () => {
    const violations = filesUnder(join(sourceRoot, 'pages'))
      .filter((path) => /\.tsx?$/.test(path))
      .filter((path) => /features\/[^'"\n]+\/(?:services|types)|(?:^|\/)services\/|shared\/api/.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(violations).toEqual([]);
  });

  it('keeps feature components presentation-only', () => {
    const violations = filesUnder(join(sourceRoot, 'features'))
      .filter((path) => path.includes(`${join('components', '')}`) && /\.tsx?$/.test(path))
      .filter((path) => /(?:^|\/)hooks\/|(?:^|\/)services\/|contexts\//.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(violations).toEqual([]);
  });

  it('keeps root services independent from feature business logic', () => {
    const violations = filesUnder(join(sourceRoot, 'services'))
      .filter((path) => /\.tsx?$/.test(path))
      .filter((path) => /features\//.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(violations).toEqual([]);
  });

  it('keeps exported feature contracts inside the owning types directory', () => {
    const violations = filesUnder(featuresRoot)
      .filter((path) => /\.tsx?$/.test(path) && !path.includes(`${join('types', '')}`))
      .filter((path) => /^export\s+(?:interface|type)\s+[A-Za-z_$]/m.test(readFileSync(path, 'utf8')))
      .map((path) => relative(root, path));
    expect(violations).toEqual([]);
  });

  it('does not let a feature import another feature private utility', () => {
    const violations = filesUnder(featuresRoot)
      .filter((path) => /\.tsx?$/.test(path))
      .flatMap((path) => {
        const importerRelative = relative(featuresRoot, path);
        const importerFeature = importerRelative.split(/[\\/]/)[0];
        const source = readFileSync(path, 'utf8');
        return [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)]
          .map((match) => match[1])
          .filter((specifier) => specifier.startsWith('.'))
          .map((specifier) => resolve(dirname(path), specifier))
          .filter((resolved) => {
            const targetRelative = relative(featuresRoot, resolved);
            if (targetRelative.startsWith('..')) return false;
            const targetParts = targetRelative.split(/[\\/]/);
            return targetParts[0] !== importerFeature && targetParts[1] === 'utils';
          })
          .map(() => relative(root, path));
      });
    expect([...new Set(violations)]).toEqual([]);
  });

  it('keeps backend DTO declarations generated instead of handwritten', () => {
    const violations = filesUnder(featuresRoot)
      .filter((path) => /[\\/]types[\\/]dto[\\/].*\.dto\.ts$/.test(path))
      .filter((path) => /^(?:export\s+interface|export\s+type\s+\w+\s*=\s*{)/m.test(readFileSync(path, 'utf8')))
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
      'src/app',
      'src/shared/services',
      'src/shared/components',
      'src/shared/styles',
      'src/features/auth/services/authService.ts',
      'src/features/profile/services/profileService.ts',
      'src/features/profile/hooks/useProfile.ts',
      'src/features/notifications/services/notificationsApi.ts',
      'src/features/notifications/hooks/useNotifications.ts',
      'src/features/classes/storage.ts',
      'src/features/classes/validation.ts',
      'src/shared/hooks/useApiHealth.ts',
      'src/features/profile/dto.ts',
      'src/features/profile/types.ts',
      'src/features/auth/types/dto.ts',
      'src/features/auth/validation.ts',
      'src/features/auth/services/authStorage.ts',
      'src/features/classes/types.ts',
      'src/features/notifications/types.ts',
      'src/features/notifications/notificationTarget.ts',
      'src/features/landing/types.ts',
    ].filter((path) => existsSync(join(root, path)));
    const featureRootScaffolds = filesUnder(featuresRoot)
      .filter((path) => {
        const parts = relative(featuresRoot, path).split(/[\\/]/);
        return parts.length === 2 && /^(?:types|validation)\.ts$/.test(parts[1]);
      })
      .map((path) => relative(root, path));
    const gitkeep = filesUnder(sourceRoot).filter((path) => path.endsWith('.gitkeep')).map((path) => relative(root, path));
    expect({ forbidden, featureRootScaffolds, gitkeep }).toEqual({ forbidden: [], featureRootScaffolds: [], gitkeep: [] });
  });
});
