const numberFmt = new Intl.NumberFormat("en-US")

export function formatNumber(n: number) {
  return numberFmt.format(n)
}

export function formatDelta(
  current: number,
  previous: number
): { label: string; trend: "up" | "down" | "flat" } {
  if (previous === 0 && current === 0) return { label: "0%", trend: "flat" }
  if (previous === 0) return { label: "new", trend: "up" }
  const pct = ((current - previous) / previous) * 100
  const rounded = Math.round(pct)
  return {
    label: `${rounded > 0 ? "+" : ""}${rounded}%`,
    trend: rounded > 0 ? "up" : rounded < 0 ? "down" : "flat",
  }
}

export function formatDateTime(d: Date | string) {
  return new Date(d).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatDate(d: Date | string) {
  return new Date(d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export function relativeTime(d: Date | string, now: Date = new Date()) {
  const diff = (now.getTime() - new Date(d).getTime()) / 1000
  if (diff < 60) return "just now"
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}d ago`
  return formatDate(d)
}

export function humanizeAction(action: string) {
  const [entity, verb] = action.split(".")
  return `${entity.charAt(0).toUpperCase()}${entity.slice(1)} ${(verb ?? "").replace(/_/g, " ")}`
}
