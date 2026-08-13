import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const temporaryDirectories: string[] = [];

function createFixture() {
  const directory = mkdtempSync(join(tmpdir(), 'tuteclass-api-generator-'));
  temporaryDirectories.push(directory);
  copyFileSync(resolve('openapi/openapi.json'), join(directory, 'openapi.json'));
  mkdirSync(join(directory, 'src/shared/api/generated'), { recursive: true });
  return directory;
}

function runGenerator(directory: string, ...arguments_: string[]) {
  const result = spawnSync(process.execPath, [
    resolve('scripts/generate-api-by-domain.mjs'),
    'openapi.json',
    ...arguments_,
  ], { cwd: directory, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
  return result.stdout;
}

describe('OpenAPI domain generator', { timeout: 20_000 }, () => {
  afterEach(() => {
    temporaryDirectories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
  });

  it('filters operations by tag, retains recursive DTO refs and generates stable DTO-only output', () => {
    const directory = createFixture();
    runGenerator(directory);
    const generatedDirectory = join(directory, 'src/shared/api/generated');
    const auth = readFileSync(join(generatedDirectory, 'auth.schema.d.ts'), 'utf8');
    const users = readFileSync(join(generatedDirectory, 'users.schema.d.ts'), 'utf8');
    const health = readFileSync(join(generatedDirectory, 'health.schema.d.ts'), 'utf8');
    const classes = readFileSync(join(generatedDirectory, 'classes.schema.d.ts'), 'utf8');

    expect(auth).toContain('* - POST /api/auth/login');
    expect(auth).toContain('AuthResponseDto');
    expect(auth).toContain('AuthUserDto');
    expect(auth).not.toContain('/api/users/me');
    expect(users).toContain('* - GET /api/users/me');
    expect(users).not.toContain('/api/auth/login');
    expect(health).toContain('* - GET /api/Health/ping');
    expect(classes).toContain('* - GET /api/classes/create-options');
    expect(classes).toContain('* - GET /api/classes/{classId}/invitations');
    expect(classes).toContain('* - POST /api/classes/images');
    expect(classes).toContain('CreateClassOptionsDto');
    expect(classes).toContain('CreateClassResultDto');
    expect(classes).toContain('ClassInvitationsListDto');
    expect(classes).toContain('GradeLevelOptionDto');
    expect(classes).toContain('SubjectOptionDto');
    expect(classes).not.toContain('/api/auth/login');
    expect(auth).toContain('export type paths = Record<string, never>');
    expect(auth).not.toContain('readonly post:');
    expect(auth.split('\n').length).toBeLessThan(180);
    expect(users.split('\n').length).toBeLessThan(150);
    expect(classes.split('\n').length).toBeLessThan(500);

    runGenerator(directory);
    expect(readFileSync(join(generatedDirectory, 'auth.schema.d.ts'), 'utf8')).toBe(auth);
  });

  it('detects drift in check mode without rewriting generated files', () => {
    const directory = createFixture();
    runGenerator(directory);
    const authPath = join(directory, 'src/shared/api/generated/auth.schema.d.ts');
    writeFileSync(authPath, '// intentionally stale\n', 'utf8');

    expect(() => runGenerator(directory, '--check')).toThrow();
    expect(readFileSync(authPath, 'utf8')).toBe('// intentionally stale\n');
  });

  it('accepts equivalent generated files with Windows line endings', () => {
    const directory = createFixture();
    runGenerator(directory);
    const authPath = join(directory, 'src/shared/api/generated/auth.schema.d.ts');
    const authWithCrlf = readFileSync(authPath, 'utf8').replace(/\n/g, '\r\n');
    writeFileSync(authPath, authWithCrlf, 'utf8');

    expect(() => runGenerator(directory, '--check')).not.toThrow();
    expect(readFileSync(authPath, 'utf8')).toBe(authWithCrlf);
  });
});
