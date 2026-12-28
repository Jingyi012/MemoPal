import { mapLocalhostForExpoGo, trimTrailingSlash } from '@/utils/network/localhost';
import { apiBaseUrl } from '@/utils/network/apiBaseUrl';
import { resolveMediaPath } from './mediaUrlResolver';

export function resolveMediaUrl(rawPath?: string | null): string {
  const configured = process.env.EXPO_PUBLIC_MEDIA_BASE_URL?.trim();
  const baseUrl = configured ? mapLocalhostForExpoGo(trimTrailingSlash(configured)) : `${apiBaseUrl}/files`;
  return resolveMediaPath(rawPath, apiBaseUrl, baseUrl, mapLocalhostForExpoGo);
}
