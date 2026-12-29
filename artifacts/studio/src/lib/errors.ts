export function errorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = error.data;
    if (typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string') {
      return data.error;
    }
    return fallback;
  }
  if (error instanceof DOMException) {
    return error.name === 'QuotaExceededError'
      ? 'This browser is out of storage. Clear some saved looks and try again.'
      : fallback;
  }
  return error instanceof Error && !(error instanceof TypeError) && error.message ? error.message : fallback;
}
