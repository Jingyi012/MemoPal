import type { NumberPegItem } from '@/features/number-peg/types/numberPeg.types';
import type { TranslationFunction, TranslationKey } from '@/core/i18n/useTranslation';

type StarterPegTranslation = {
  number: number;
  keyword: string;
  nameKey: TranslationKey<'numberPeg'>;
  descriptionKey: TranslationKey<'numberPeg'>;
};

const STARTER_PEG_TRANSLATIONS: readonly StarterPegTranslation[] = [
  { number: 1, keyword: 'Candle', nameKey: 'peg1Name', descriptionKey: 'peg1Description' },
  { number: 2, keyword: 'Swan', nameKey: 'peg2Name', descriptionKey: 'peg2Description' },
  { number: 3, keyword: 'Heart', nameKey: 'peg3Name', descriptionKey: 'peg3Description' },
  { number: 4, keyword: 'Sailboat', nameKey: 'peg4Name', descriptionKey: 'peg4Description' },
  { number: 5, keyword: 'Hand', nameKey: 'peg5Name', descriptionKey: 'peg5Description' },
  { number: 6, keyword: 'Elephant', nameKey: 'peg6Name', descriptionKey: 'peg6Description' },
  { number: 7, keyword: 'Rainbow', nameKey: 'peg7Name', descriptionKey: 'peg7Description' },
  { number: 8, keyword: 'Snowman', nameKey: 'peg8Name', descriptionKey: 'peg8Description' },
  { number: 9, keyword: 'Balloon', nameKey: 'peg9Name', descriptionKey: 'peg9Description' },
  { number: 10, keyword: 'Bat & ball', nameKey: 'peg10Name', descriptionKey: 'peg10Description' },
];

/**
 * Localizes the authored starter anchors while leaving admin/custom anchor
 * definitions untouched. User-entered memory content is never translated.
 */
export function localizeNumberPeg(item: NumberPegItem, t: TranslationFunction<'numberPeg'>): NumberPegItem {
  const starterPeg = STARTER_PEG_TRANSLATIONS.find((peg) => peg.number === item.number);
  if (!starterPeg || item.keyword !== starterPeg.keyword) return item;

  const keyword = t(starterPeg.nameKey);
  const description = t(starterPeg.descriptionKey);
  return {
    ...item,
    keyword: keyword === starterPeg.nameKey ? item.keyword : keyword,
    description: description === starterPeg.descriptionKey ? item.description : description,
  };
}
