function normalizePathPrefix(path?: string): string {
  const value = (path ?? '').trim();
  if (!value) return '';

  const withLeadingSlash = value.startsWith('/') ? value : `/${value}`;
  const normalized = withLeadingSlash.replace(/\/+$/, '');
  return normalized === '/' ? '' : normalized;
}

function normalizeRelativePath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed) return '/';
  return `/${trimmed.replace(/^\/+/, '')}`;
}

function hasPathPrefix(path: string, prefix: string): boolean {
  if (!prefix) return true;
  return path === prefix || path.startsWith(`${prefix}/`);
}

function collapseDuplicatePrefix(path: string, prefix: string): string {
  if (!prefix || !path) return path;

  let current = path;
  const duplicatedPrefix = `${prefix}${prefix}/`;
  while (current.startsWith(duplicatedPrefix)) {
    current = current.slice(prefix.length);
  }

  return current;
}

function getBaseInfo(baseUrl: string): { origin: string; pathPrefix: string } {
  if (!baseUrl) return { origin: '', pathPrefix: '' };

  try {
    const url = new URL(baseUrl);
    return {
      origin: url.origin,
      pathPrefix: normalizePathPrefix(url.pathname),
    };
  } catch {
    return { origin: '', pathPrefix: '' };
  }
}

export function resolveMediaPath(rawPath: string | null | undefined, apiBaseUrl: string, baseUrl: string, mapLocalhostForExpoGo: (url: string) => string): string {
  if (!rawPath) return '';

  const path = rawPath.trim();
  if (!path) return '';
  if (/^(blob:|data:|file:|content:)/i.test(path)) return path;

  // Bundled API assets (such as starter Palace scenes) are served from the
  // API host rather than the user-upload media directory.
  if (path.startsWith('/assets/')) {
    return `${apiBaseUrl}${path}`;
  }

  const { origin, pathPrefix } = getBaseInfo(baseUrl);

  if (/^https?:\/\//i.test(path)) {
    if (!pathPrefix) {
      return mapLocalhostForExpoGo(path);
    }

    try {
      const absoluteUrl = new URL(path);
      // API-bundled assets are not part of the upload directory, even when
      // the server returns an absolute URL on the same origin as /files.
      if (absoluteUrl.pathname.startsWith('/assets/')) return mapLocalhostForExpoGo(absoluteUrl.toString());
      const sameOrigin = absoluteUrl.origin.toLowerCase() === origin.toLowerCase();
      if (!sameOrigin || hasPathPrefix(absoluteUrl.pathname, pathPrefix)) {
        absoluteUrl.pathname = collapseDuplicatePrefix(absoluteUrl.pathname, pathPrefix);
        return mapLocalhostForExpoGo(absoluteUrl.toString());
      }

      absoluteUrl.pathname = `${pathPrefix}${normalizeRelativePath(absoluteUrl.pathname)}`;
      absoluteUrl.pathname = collapseDuplicatePrefix(absoluteUrl.pathname, pathPrefix);
      return mapLocalhostForExpoGo(absoluteUrl.toString());
    } catch {
      return mapLocalhostForExpoGo(path);
    }
  }

  const normalizedPath = normalizeRelativePath(path);
  const mediaPath = hasPathPrefix(normalizedPath, pathPrefix)
    ? normalizedPath
    : `${pathPrefix}${normalizedPath}`;
  const normalizedMediaPath = collapseDuplicatePrefix(mediaPath, pathPrefix);

  if (origin) return `${origin}${normalizedMediaPath}`;
  return `${baseUrl}${normalizedMediaPath}`;
}
