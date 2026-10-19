/**
 * Display formatting shared across the app. Pinned to English so the
 * interface never mixes languages (e.g. Finnish "klo" next to English
 * text) whatever the visitor's browser language is. Times are shown in the
 * visitor's own time zone.
 */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

/** 10000 -> "10,000". */
export function formatPoints(value: number | null | undefined): string {
  if (value === null || value === undefined) return "-";
  return Number.isFinite(value) ? value.toLocaleString("en-US") : String(value);
}
