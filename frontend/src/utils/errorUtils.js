/**
 * Extract a readable message and field-level errors from an Axios/DRF error.
 */
export function parseApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (!data) {
    return { message: error?.message || fallback, fieldErrors: {} };
  }
  if (typeof data === 'string') {
    return { message: data, fieldErrors: {} };
  }
  if (data.detail) {
    const detail = Array.isArray(data.detail) ? data.detail[0] : data.detail;
    return { message: String(detail), fieldErrors: {} };
  }
  if (data.non_field_errors) {
    const msg = Array.isArray(data.non_field_errors)
      ? data.non_field_errors[0]
      : data.non_field_errors;
    return { message: String(msg), fieldErrors: {} };
  }

  const fieldErrors = {};
  let firstMessage = null;
  for (const [key, val] of Object.entries(data)) {
    const text = Array.isArray(val) ? String(val[0]) : String(val);
    fieldErrors[key] = text;
    if (!firstMessage) firstMessage = `${key.replace(/_/g, ' ')}: ${text}`;
  }

  return {
    message: firstMessage || fallback,
    fieldErrors,
  };
}

