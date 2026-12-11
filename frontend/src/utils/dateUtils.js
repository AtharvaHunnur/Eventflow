/**
 * Convert a UTC ISO timestamp from Django into a browser-local "YYYY-MM-DDTHH:mm" string
 * suitable for <input type="datetime-local" />.
 */
export function utcIsoToLocalInput(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return String(isoString).slice(0, 16);
  }
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Convert a browser-local "YYYY-MM-DDTHH:mm" input value into an explicit UTC ISO string
 * so Django (TIME_ZONE = 'UTC') stores the exact intended instant.
 */
export function localInputToUtcIso(localValue) {
  if (!localValue) return '';
  const date = new Date(localValue);
  if (Number.isNaN(date.getTime())) return localValue;
  return date.toISOString();
}

export function getLocalTimezoneName() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
  } catch {
    return 'Local Time';
  }
}

