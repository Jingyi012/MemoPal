import { isAxiosError } from 'axios';

// Only for GET /auth/login-methods. Session creation must never be replayed.
export function retryDiscovery(count: number, error: unknown) {
  if (count >= 2 || !isAxiosError(error)) return false;
  if (error.response) return [408, 502, 503, 504].includes(error.response.status);
  return ['ERR_NETWORK', 'ETIMEDOUT', 'ECONNABORTED'].includes(error.code ?? '');
}

export function loginFailure(error: unknown, google: boolean, zh = false) {
  const method = zh ? (google ? 'Google 登录' : '登录') : google ? 'Google sign-in' : 'Sign-in';
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (status === 408 || status === 504 || ['ETIMEDOUT', 'ECONNABORTED'].includes(error.code ?? ''))
      return zh ? '连接超时，请重试。' : 'MemoPal took too long to respond. Please try again.';
    if (!status && error.code === 'ERR_NETWORK')
      return zh
        ? '无法连接 MemoPal，请检查网络后重试。'
        : 'Could not reach MemoPal. Check your connection and try again.';
    if (status === 429)
      return zh ? '尝试次数过多，请稍后再试。' : 'Too many attempts. Wait a few minutes before trying again.';
    if (status && status >= 500)
      return zh
        ? 'MemoPal 服务异常（' + status + '），请稍后再试。'
        : 'MemoPal service error (' + status + '). Please try again later.';
    if (status === 401 || status === 403)
      return zh
        ? google
          ? 'Google 登录被拒绝，请使用管理员账号或密码登录。'
          : '登录失败，请检查邮箱和密码。'
        : google
          ? 'MemoPal rejected Google sign-in (' +
            status +
            '). Use an existing administrator account or sign in with your password.'
          : 'Sign-in rejected. Check your email and password.';
    if (status)
      return zh
        ? method + '失败（HTTP ' + status + '），请重试。'
        : method + ' failed (HTTP ' + status + '). Please try again.';
  }
  if (google && error instanceof Error && error.message === 'Administrator access required.')
    return zh
      ? 'Google 登录失败，当前工作区需要管理员权限。'
      : 'Google sign-in failed. This workspace requires administrator access.';
  return zh ? method + '失败，请重试。' : method + ' failed. Please try again.';
}
