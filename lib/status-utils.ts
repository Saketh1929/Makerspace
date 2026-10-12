/**
 * Normalizes a database or API key for a lookup map.
 * Ensures the string is lowercase and trimmed so that "Assigned", "assigned ", and "ASSIGNED" all map to "assigned".
 */
export function normalizeKey(key: any): string {
  if (key === null || key === undefined) return "";
  return String(key).trim().toLowerCase();
}

/**
 * Safely looks up a value in a mapping object.
 * If the normalized key does not exist, it returns the provided fallback.
 */
export function safeLookup<T>(map: Record<string, T>, key: any, fallback: T): T {
  const normalized = normalizeKey(key);
  return map[normalized] !== undefined ? map[normalized] : fallback;
}

/**
 * Normalizes and looks up a string label, with a default fallback to the original key or "Unknown".
 * Replaces unsafe string operations on lookup maps.
 */
export function safeLabel(map: Record<string, string>, key: any, fallbackLabel?: string): string {
  const normalized = normalizeKey(key);
  if (map[normalized]) return map[normalized];
  if (fallbackLabel) return fallbackLabel;
  // Fallback to capitalizing the original key if missing
  if (typeof key === "string" && key.trim().length > 0) {
    const trimmed = key.trim();
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }
  return "Unknown";
}
