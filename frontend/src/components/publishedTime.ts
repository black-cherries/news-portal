/** Allowed lead of a publisher's clock over ours before a publication time counts as future-dated. */
const CLOCK_SKEW_MS = 5 * 60 * 1000

/**
 * The publisher's publication time if it is plausible, else null. A time later
 * than when we first saw the item (e.g. a scheduled story dated next week) is
 * not shown as its publication time; lists fall back to the labelled ingestion
 * time, matching how the API orders it. The raw value stays on the detail page.
 */
export function plausiblePublishedAt(publishedAt: string | null, ingestedAt: string): string | null {
  if (!publishedAt) return null
  return Date.parse(publishedAt) - Date.parse(ingestedAt) > CLOCK_SKEW_MS ? null : publishedAt
}
