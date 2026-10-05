import { prepareAssignmentMarkdown } from '@/shared/components/question-content/mathpixMarkdown'

/** AI feedback can contain TeX without Markdown math delimiters. */
export function prepareAiFeedbackMarkdown(content: string): string {
  const hasMath = (value: string) => /\\[a-zA-Z]+|[A-Za-z][_^]|[=≤≥≠±]/.test(value)
  // Reuse the upload/assignment preview's MathLive repair and delimiter cleanup.
  const normalized = prepareAssignmentMarkdown(content)
    .replace(/\\\\(?=[a-zA-Z()[\]])/g, '\\')
    .replace(/`([^`\n]+)`/g, (original, value: string) => hasMath(value) ? value : original)
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, value: string) => `$$${value.trim()}$$`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, value: string) => `$${value.trim()}$`)

  // Keep existing math and code intact. Only repair un-delimited text.
  return normalized.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$|```[\s\S]*?```|`[^`\n]*`)/g)
    .map((part, index) => {
      if (index % 2) return part
      return part.split('\n').map(line => {
        const trimmed = line.trim()
        if (!hasMath(trimmed)) return line
        const labelled = trimmed.match(/^([^:]+:)\s*(.+)$/)
        if (labelled && hasMath(labelled[2])
          && !/[A-Za-z]{3,}|[\u00c0-\u024f\u1e00-\u1eff]/.test(labelled[2].replace(/\\text\{[^}]*\}/g, '').replace(/\\[a-zA-Z]+/g, ''))) {
          return `${labelled[1]} $${labelled[2]}$`
        }
        // A standalone expression may include \text{...}; retain it as one formula.
        const outsideGroups = trimmed.replace(/\\text\{[^}]*\}/g, '').replace(/\\[a-zA-Z]+/g, '')
        if (!/[A-Za-z]{3,}|[\u00c0-\u024f\u1e00-\u1eff]/.test(outsideGroups)) return `$${trimmed}$`
        // Within prose, render TeX commands (including nested fraction arguments)
        // and identifiers with subscripts/superscripts independently.
        const group = '\\{(?:[^{}]|\\{[^{}]*\\})*\\}'
        const expression = new RegExp(`\\\\[a-zA-Z]+(?:\\s*${group})*(?:[_^](?:${group}|[A-Za-z0-9]))*|[A-Za-z](?:[_^](?:${group}|[A-Za-z0-9]))+`, 'g')
        return line.replace(expression, value => `$${value}$`)
      }).join('\n')
    }).join('')
}
