import { pictureNames } from '../../../../../../shared/assets/wordArt/names.ts';

// Exact names only. Keywords such as “cold” on an ice cream would make poor answer keys.
export function wordPictureKey(text: string, language?: string | null): string | undefined {
  const name = text.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu, ' ');
  const locale = language?.toLowerCase().split('-')[0] || (/\p{Script=Han}/u.test(name) ? 'zh' : 'en');
  if (!Object.hasOwn(pictureNames, locale)) return undefined;
  const names = pictureNames[locale];
  return Object.hasOwn(names, name) ? names[name] : undefined;
}
