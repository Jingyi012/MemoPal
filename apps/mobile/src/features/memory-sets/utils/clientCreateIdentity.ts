export type ClientCreateIdentity = {
  clientCreateId: string;
  requestFingerprint: string;
};

export function parseClientCreateIdentity(raw: string | null): ClientCreateIdentity | null {
  if (!raw) return null;

  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value)) return null;
    if (
      typeof value.clientCreateId !== 'string' ||
      value.clientCreateId.length === 0 ||
      value.clientCreateId.length > 120
    ) {
      return null;
    }
    if (
      typeof value.requestFingerprint !== 'string' ||
      !/^[a-f\d]{64}$/i.test(value.requestFingerprint)
    ) {
      return null;
    }
    return {
      clientCreateId: value.clientCreateId,
      requestFingerprint: value.requestFingerprint,
    };
  } catch {
    return null;
  }
}

export function resolveClientCreateIdentity(
  existing: ClientCreateIdentity | null,
  requestFingerprint: string,
  createId: () => string,
): ClientCreateIdentity {
  if (existing?.requestFingerprint === requestFingerprint) return existing;
  return { clientCreateId: createId(), requestFingerprint };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
