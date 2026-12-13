type RuntimePlatform = 'android' | 'ios' | 'web' | string;

function isLoopbackHost(host: string) {
  const normalized = host.toLowerCase().replace(/^\[|\]$/g, '');
  return normalized === 'localhost' || normalized === '::1' || /^127(?:\.\d{1,3}){3}$/.test(normalized);
}

export function mapLocalhostForPlatform(
  url: string,
  platform: RuntimePlatform,
  developmentHost: string | null,
  isDevelopment: boolean,
) {
  const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');
  if (!isDevelopment || platform === 'web') return trimTrailingSlash(url);

  try {
    const parsed = new URL(url);
    if (!isLoopbackHost(parsed.hostname)) return trimTrailingSlash(parsed.toString());

    if (developmentHost && !isLoopbackHost(developmentHost)) {
      parsed.hostname = developmentHost;
    } else if (platform === 'android') {
      // Android's 127.0.0.1 is the emulator. 10.0.2.2 is the host machine.
      parsed.hostname = '10.0.2.2';
    }

    return trimTrailingSlash(parsed.toString());
  } catch {
    return trimTrailingSlash(url);
  }
}
