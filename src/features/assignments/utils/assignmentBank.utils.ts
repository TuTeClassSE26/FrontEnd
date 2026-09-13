export function formatDate(dateString: string): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`
}

