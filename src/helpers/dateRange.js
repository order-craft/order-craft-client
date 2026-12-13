// Date helpers for dashboard filters. Date inputs give "YYYY-MM-DD" in the
// user's local calendar; the API compares against UTC timestamps, so a range
// has to be sent as the exact local start and end of those days.

export const toLocalISODate = (date) => {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

const parseLocalDate = (isoDate) => {
  const [y, m, d] = String(isoDate).split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export const startOfLocalDay = (isoDate) => {
  const date = parseLocalDate(isoDate)
  date.setHours(0, 0, 0, 0)
  return date
}

export const endOfLocalDay = (isoDate) => {
  const date = parseLocalDate(isoDate)
  date.setHours(23, 59, 59, 999)
  return date
}

// Monday of the current week, as "YYYY-MM-DD".
export const startOfWeekISO = (now = new Date()) => {
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  return toLocalISODate(monday)
}
