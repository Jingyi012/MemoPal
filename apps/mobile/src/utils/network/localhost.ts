import ExpoConstants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';
import { mapLocalhostForPlatform } from './localhostMapping';

function normalizeHost(rawValue: string | undefined | null) {
  if (!rawValue) return null;

  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  try {
    const parseInput = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(trimmed)
      ? trimmed
      : `http://${trimmed}`;
    const parsed = new URL(parseInput);
    const host = parsed.hostname?.trim();
    return host || null;
  } catch {
    const withoutProtocol = trimmed.replace(/^[a-zA-Z][a-zA-Z\d+.-]*:\/\//, '');
    const withoutPath = withoutProtocol.split('/')[0];
    if (!withoutPath) return null;

    if (withoutPath.startsWith('[')) {
      const closingIndex = withoutPath.indexOf(']');
      if (closingIndex > 1) {
        return withoutPath.slice(1, closingIndex).trim();
      }
    }

    const colonCount = (withoutPath.match(/:/g) ?? []).length;
    if (colonCount > 1) {
      return withoutPath.trim();
    }

    const host = withoutPath.split(':')[0]?.trim();
    return host || null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null
    ? value as Record<string, unknown>
    : undefined;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function resolveMetroScriptHost() {
  const nativeModules = asRecord(NativeModules);
  const sourceCode = asRecord(nativeModules?.SourceCode);
  return normalizeHost(asString(sourceCode?.scriptURL));
}

function resolveExpoHost() {
  const constants = asRecord(ExpoConstants);
  const expoGoConfig = asRecord(constants?.expoGoConfig);
  const expoConfig = asRecord(constants?.expoConfig);
  const expoConfigExtra = asRecord(expoConfig?.extra);
  const expoGoExtra = asRecord(expoConfigExtra?.expoGo);
  const manifest = asRecord(constants?.manifest);
  const manifest2 = asRecord(constants?.manifest2);
  const manifest2Extra = asRecord(manifest2?.extra);
  const manifest2ExpoGo = asRecord(manifest2Extra?.expoGo);
  const manifest2ExpoClient = asRecord(manifest2Extra?.expoClient);
  const candidates = [
    asString(expoGoConfig?.debuggerHost),
    asString(expoConfig?.hostUri),
    asString(expoGoExtra?.debuggerHost),
    asString(asRecord(manifest?.extra)?.debuggerHost),
    asString(manifest2ExpoGo?.debuggerHost),
    asString(manifest2ExpoClient?.hostUri),
    resolveMetroScriptHost(),
    process.env.EXPO_PUBLIC_DEV_HOST,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeHost(candidate);
    if (normalized) return normalized;
  }

  return null;
}

export function trimTrailingSlash(url: string) {
  return url.replace(/\/+$/, '');
}

export function mapLocalhostForExpoGo(url: string) {
  return mapLocalhostForPlatform(url, Platform.OS, resolveExpoHost(), __DEV__);
}

