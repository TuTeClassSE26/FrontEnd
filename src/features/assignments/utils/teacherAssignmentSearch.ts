interface SearchableSession {
  startDateTime: string
  lesson: { lessonNumber: number | null; title: string | null } | null
}

function foldChar(char: string) {
  return char
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
}

/** Lower-case, strip Vietnamese diacritics, collapse whitespace. */
export function foldSearchText(text: string) {
  let out = ''
  for (const char of text) out += foldChar(char)
  return out.replace(/\s+/g, ' ').trim()
}

export function searchTokens(query: string) {
  const folded = foldSearchText(query)
  return folded ? folded.split(' ') : []
}

/** Text that a session contributes to a search: date, lesson number and lesson title. */
export function sessionSearchText(session: SearchableSession | null | undefined) {
  if (!session) return ''
  const parts: string[] = []
  const date = new Date(session.startDateTime)
  if (!Number.isNaN(date.getTime())) parts.push(new Intl.DateTimeFormat('vi-VN').format(date))
  const lessonNumber = session.lesson?.lessonNumber
  if (lessonNumber) parts.push(`buổi ${lessonNumber} buổi ${String(lessonNumber).padStart(2, '0')}`)
  if (session.lesson?.title) parts.push(session.lesson.title)
  return parts.join(' ')
}

/** True when every token appears in the title or in the session text (accent-insensitive). */
export function matchesSearch(tokens: string[], title: string, session: SearchableSession | null | undefined) {
  if (!tokens.length) return true
  const haystack = foldSearchText(`${title} ${sessionSearchText(session)}`)
  return tokens.every((token) => haystack.includes(token))
}

export interface HighlightPart {
  text: string
  match: boolean
}

/** Split text into parts, marking ranges that match any token (accent-insensitive). */
export function highlightParts(text: string, tokens: string[]): HighlightPart[] {
  if (!tokens.length || !text) return [{ text, match: false }]
  const chars = Array.from(text)
  let folded = ''
  const owner: number[] = []
  chars.forEach((char, index) => {
    const piece = foldChar(char)
    for (let i = 0; i < piece.length; i += 1) owner.push(index)
    folded += piece
  })
  const marked = Array.from({ length: chars.length }, () => false)
  for (const token of tokens) {
    let from = folded.indexOf(token)
    while (from !== -1) {
      for (let i = from; i < from + token.length; i += 1) marked[owner[i]] = true
      from = folded.indexOf(token, from + token.length)
    }
  }
  const parts: HighlightPart[] = []
  chars.forEach((char, index) => {
    const last = parts[parts.length - 1]
    if (last && last.match === marked[index]) last.text += char
    else parts.push({ text: char, match: marked[index] })
  })
  return parts
}
