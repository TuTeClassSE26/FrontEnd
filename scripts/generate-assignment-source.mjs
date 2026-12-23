import { readFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'
import katex from 'katex'
import 'katex/contrib/mhchem'
import { chromium } from '@playwright/test'

// Build the fixed source PDF from the same initial fixture as the mock editor.
const source = await readFile('src/mocks/assignments/prePublishAssignmentDraft.mock-data.ts', 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText
const { createMockPrePublishAssignmentEditor } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
const data = createMockPrePublishAssignmentEditor('mock', 'Lớp mẫu')
const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const content = (value) => value.split(/(\$[^$]+\$)/g).map((part) => part.startsWith('$')
  ? katex.renderToString(part.slice(1, -1), { throwOnError: true, strict: false }) : escape(part)).join('')
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(pathToFileURL(resolve('node_modules/katex/dist/')).href)
  await page.setContent(`<html lang="vi"><head><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(resolve('node_modules/katex/dist/katex.min.css')).href}"><style>
    body{font:14px Arial,sans-serif;color:#0b2f66;line-height:1.7} h1{text-align:center;font-size:22px} header{text-align:center;border-bottom:2px solid #0b2f66;margin-bottom:24px} article{break-inside:avoid;margin:18px 0} .choices{display:grid;grid-template-columns:1fr 1fr;gap:8px} .katex{font-size:1.1em}
    </style></head><body><header><h1>Đề mẫu Toán – Lý – Hóa</h1><p>60 phút · 25 câu · 10 điểm</p></header>${data.questions.map((question) => `<article><strong>Câu ${question.orderIndex} (${question.score} điểm).</strong> ${content(question.content)}<div class="choices">${question.options.map((option) => `<div><b>${option.label}.</b> ${content(option.content)}</div>`).join('')}</div></article>`).join('')}</body></html>`)
  await page.evaluate(() => document.fonts.ready)
  await mkdir('public/assets/mock-assignments', { recursive: true })
  await page.pdf({ path: 'public/assets/mock-assignments/de-goc-25-cau.pdf', format: 'A4', margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' }, printBackground: true })
} finally { await browser.close() }
