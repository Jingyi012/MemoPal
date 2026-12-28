import { mapLocalhostForExpoGo, trimTrailingSlash } from './localhost';

function resolveApiBaseUrl() {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  const strictBaseUrl =
    String(process.env.EXPO_PUBLIC_STRICT_BASE_URL).trim().toLowerCase() === 'true';
  const defaultUrl = __DEV__ ? 'http://localhost:5080/' : 'https://memopal-api.cheehong.cloud';

  if (!configured) return mapLocalhostForExpoGo(defaultUrl);

  if (!/^https?:\/\//i.test(configured)) {
    console.warn('EXPO_PUBLIC_API_BASE_URL is invalid, falling back to default API URL.');
    return mapLocalhostForExpoGo(defaultUrl);
  }

  return strictBaseUrl ? trimTrailingSlash(configured) : mapLocalhostForExpoGo(configured);
}

export const apiBaseUrl = resolveApiBaseUrl();
