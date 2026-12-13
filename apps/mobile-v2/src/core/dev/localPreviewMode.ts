/** Client-only fixtures are never enabled in a release build. */
export function allowsLocalPreview(development: boolean, flag: string | undefined): boolean {
  return development && String(flag).trim().toLowerCase() === 'true';
}

export const isLocalPreviewEnabled = allowsLocalPreview(
  typeof __DEV__ !== 'undefined' && __DEV__,
  process.env.EXPO_PUBLIC_LOCAL_DEV_MODE,
);

export const LOCAL_PREVIEW_USER_ID = 'local-preview-user';
export function isLocalPreviewAccount(enabled: boolean, userId: string | null | undefined): boolean {
  return enabled && userId === LOCAL_PREVIEW_USER_ID;
}
