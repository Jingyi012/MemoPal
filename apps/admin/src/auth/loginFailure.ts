import { isAxiosError } from 'axios';

// Only for GET /auth/login-methods. Session creation must never be replayed.
export function retryDiscovery(count: number, error: unknown) {
  if (count >= 2 || !isAxiosError(error)) return false;
  if (error.response) return [408, 502, 503, 504].includes(error.response.status);
  return ['ERR_NETWORK', 'ETIMEDOUT', 'ECONNABORTED'].includes(error.code ?? '');
}

export function loginFailure(error: unknown, google: boolean) {
  const method = google ? 'Google sign-in' : 'Sign-in';
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (status === 408 || status === 504 || ['ETIMEDOUT','ECONNABORTED'].includes(error.code ?? ''))
      return 'MemoPal took too long to respond. Please try again.';
    if (!status && error.code === 'ERR_NETWORK')
      return 'Could not reach MemoPal. Check your connection and try again.';
    if (status === 429) return 'Too many attempts. Wait a few minutes before trying again.';
    if (status && status >= 500) return 'MemoPal service error (' + status + '). Please try again later.';
    if (status === 401 || status === 403)
      return google ? 'MemoPal rejected Google sign-in (' + status + '). Use an existing administrator account or sign in with your password.'
        : 'Sign-in rejected. Check your email and password.';
    if (status) return method + ' failed (HTTP ' + status + '). Please try again.';
  }
  if (google && error instanceof Error && error.message === 'Administrator access required.')
    return 'Google sign-in failed. This workspace requires administrator access.';
  return method + ' failed. Please try again.';
}
