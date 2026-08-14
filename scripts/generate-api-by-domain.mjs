import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import openapiTS, { astToString, COMMENT_HEADER } from 'openapi-typescript';

const domains = [
  { name: 'auth', tag: 'Auth' },
  { name: 'users', tag: 'Users' },
  { name: 'health', tag: 'Health' },
  { name: 'classes', tag: 'Classes' },
];

const httpMethods = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace']);
const outputDirectory = resolve('src/shared/api/generated');

function normalizeLineEndings(value) {
  return value.replace(/\r\n/g, '\n');
}

function parseArguments(argv) {
  let check = false;
  let snapshot;
  let source;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--check') {
      check = true;
    } else if (argument === '--snapshot') {
      snapshot = argv[index + 1];
      index += 1;
    } else if (!source) {
      source = argument;
    }
  }
  source ??= 'openapi/openapi.json';
  return { check, snapshot, source };
}

async function loadDocument(source) {
  if (/^https?:\/\//i.test(source)) {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`Cannot load OpenAPI document: HTTP ${response.status}.`);
    return response.json();
  }

  return JSON.parse(await readFile(resolve(source), 'utf8'));
}

function decodePointerPart(value) {
  return decodeURIComponent(value).replaceAll('~1', '/').replaceAll('~0', '~');
}

function readPointer(document, reference) {
  if (!reference.startsWith('#/')) return undefined;
  return reference
    .slice(2)
    .split('/')
    .map(decodePointerPart)
    .reduce((current, key) => current?.[key], document);
}

function collectReferences(value, references, visited = new Set()) {
  if (!value || typeof value !== 'object') return;
  if (visited.has(value)) return;
  visited.add(value);

  if (Array.isArray(value)) {
    value.forEach((item) => collectReferences(item, references, visited));
    return;
  }

  if (typeof value.$ref === 'string' && value.$ref.startsWith('#/components/')) {
    references.add(value.$ref);
  }
  Object.values(value).forEach((item) => collectReferences(item, references, visited));
}

function assignPointer(document, reference, value) {
  const parts = reference.slice(2).split('/').map(decodePointerPart);
  let target = document;
  for (const part of parts.slice(0, -1)) {
    target[part] ??= {};
    target = target[part];
  }
  target[parts.at(-1)] = value;
}

function filterDocument(sourceDocument, tag) {
  const paths = {};

  for (const [path, pathItem] of Object.entries(sourceDocument.paths ?? {})) {
    const filteredPathItem = {};
    if (pathItem.parameters) filteredPathItem.parameters = pathItem.parameters;

    for (const [key, operation] of Object.entries(pathItem)) {
      if (!httpMethods.has(key) || !operation?.tags?.includes(tag)) continue;
      filteredPathItem[key] = operation;
    }

    if (Object.keys(filteredPathItem).some((key) => httpMethods.has(key))) {
      paths[path] = filteredPathItem;
    }
  }

  const filtered = {
    openapi: sourceDocument.openapi,
    info: sourceDocument.info,
    paths,
    components: {},
  };

  const pending = new Set();
  const handled = new Set();
  const visited = new Set();
  collectReferences(paths, pending, visited);

  while (pending.size > 0) {
    const reference = pending.values().next().value;
    pending.delete(reference);
    if (handled.has(reference)) continue;
    handled.add(reference);

    const referencedValue = readPointer(sourceDocument, reference);
    if (referencedValue === undefined) {
      throw new Error(`Missing OpenAPI reference ${reference} in ${tag} domain.`);
    }
    assignPointer(filtered, reference, referencedValue);
    collectReferences(referencedValue, pending, visited);
  }

  if (sourceDocument.components?.securitySchemes) {
    filtered.components.securitySchemes = sourceDocument.components.securitySchemes;
  }

  return filtered;
}

async function generateDomain(document, domain) {
  const filtered = filterDocument(document, domain.tag);
  if (Object.keys(filtered.paths).length === 0) {
    throw new Error(`No OpenAPI paths found for tag ${domain.tag}.`);
  }

  const sourceOperations = Object.entries(filtered.paths)
    .flatMap(([path, pathItem]) => Object.keys(pathItem)
      .filter((method) => httpMethods.has(method))
      .map((method) => `${method.toUpperCase()} ${path}`))
    .sort();
  const schemaOnlyDocument = {
    openapi: filtered.openapi,
    info: filtered.info,
    paths: {},
    components: {
      schemas: filtered.components.schemas ?? {},
    },
  };

  const ast = await openapiTS(schemaOnlyDocument, {
    alphabetize: true,
    exportType: true,
    immutable: true,
    rootTypes: true,
    rootTypesNoSchemaPrefix: true,
    silent: true,
  });
  const domainHeader = [
    '/**',
    ` * Domain: ${domain.tag}`,
    ' * Source operations used to select DTOs:',
    ...sourceOperations.map((operation) => ` * - ${operation}`),
    ' */',
    '',
  ].join('\n');
  return `${COMMENT_HEADER}${domainHeader}${astToString(ast)}`;
}

async function main() {
  const { check, snapshot, source } = parseArguments(process.argv.slice(2));
  const document = await loadDocument(source);
  const generated = await Promise.all(domains.map(async (domain) => ({
    domain,
    content: await generateDomain(document, domain),
  })));

  if (check) {
    const stale = [];
    for (const { domain, content } of generated) {
      const outputPath = resolve(outputDirectory, `${domain.name}.schema.d.ts`);
      const current = await readFile(outputPath, 'utf8').catch(() => '');
      if (normalizeLineEndings(current) !== normalizeLineEndings(content)) stale.push(outputPath);
    }
    if (stale.length > 0) {
      throw new Error(`Generated API types are stale:\n${stale.join('\n')}`);
    }
    console.info('Generated API types are up to date.');
    return;
  }

  if (snapshot) {
    await writeFile(resolve(snapshot), `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  }

  await mkdir(outputDirectory, { recursive: true });
  await Promise.all(generated.map(({ domain, content }) => (
    writeFile(resolve(outputDirectory, `${domain.name}.schema.d.ts`), content, 'utf8')
  )));
  console.info(`Generated API domains: ${domains.map(({ name }) => name).join(', ')}.`);
}

await main();
