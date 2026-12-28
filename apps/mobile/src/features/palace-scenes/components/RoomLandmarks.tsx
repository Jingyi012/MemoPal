import { AppText as Text } from '@/components/ui/AppText';
import { Check, MapPin } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoVocabularyArt, vocabularyArtwork } from '@/features/education/components/MemoVocabularyArt';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { Pressable, StyleSheet, View } from 'react-native';
import type { PalaceLocus } from '../types/palaceScene.types';
import { getPalaceLocusName } from '../utils/palaceLocalization';
import type { roomWordPlacements } from '../utils/roomWordPlacements';

type Props = {
  loci: PalaceLocus[];
  occupied: ReturnType<typeof roomWordPlacements>;
  activeId?: string;
  onChoose: (id: string) => void;
};

export function RoomLandmarks({ loci, occupied, activeId, onChoose }: Props) {
  const { styles: s, theme } = useStyles();
  const { language, t } = useTranslation('palace');
  const filled = new Set(occupied.map(entry => entry.locus.id));
  const empty = loci.filter(locus => !filled.has(locus.id));
  return <>
    {occupied.length > 0 && <>
      <Text style={s.section}>{t('roomDetailOccupied')} · {occupied.length}</Text>
      <View style={s.list}>
        {occupied.map(({ item, locus }, index) => {
          const selected = activeId === locus.id;
          return <Pressable key={locus.id} accessibilityRole="button" accessibilityState={{ selected }}
            style={[s.row, selected && s.current]} onPress={() => onChoose(locus.id)}>
            <View style={[s.art, { backgroundColor: [theme.sunTint, theme.skyTint, theme.mintTint][index % 3] }]}>
              {vocabularyArtwork(item.answer) ? <MemoVocabularyArt word={item.answer} size={38} />
                : <Text style={s.initial}>{Array.from(item.answer.trim())[0]?.toUpperCase()}</Text>}
            </View>
            <View style={s.copy}>
              <Text style={s.word}>{item.answer}</Text>
              <Text style={s.caption}>{index + 1} · {getPalaceLocusName(locus, language)}</Text>
            </View>
            {selected && <View style={s.tick}><Check color={theme.onAccent} size={appIconSizes.large} /></View>}
          </Pressable>;
        })}
      </View>
    </>}
    {empty.length > 0 && <>
      <Text style={s.section}>{t('roomDetailVacant')} · {empty.length}</Text>
      <View style={s.pills}>
        {empty.map(locus => {
          const selected = activeId === locus.id;

          return <Pressable key={locus.id} accessibilityRole="button" accessibilityState={{ selected }}
            onPress={() => onChoose(locus.id)} style={[s.pill, selected && s.current]}>
            {!occupied.length ? <Text style={s.index}>{loci.indexOf(locus) + 1}</Text>
              : selected ? <Check size={appIconSizes.medium} color={theme.violetDeep} /> : <MapPin size={appIconSizes.medium} color={theme.inkSoft} />}
            <Text style={s.name}>{getPalaceLocusName(locus, language)}</Text>
          </Pressable>;
        })}
      </View>
    </>}
  </>;
}

const useStyles = createThemedStyles(t => StyleSheet.create({
  section: { ...appTextStyles.figmaLabel, color: t.inkSoft, marginTop: appSpacing.xs },
  list: { gap: appSpacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, padding: appSpacing.sm, paddingRight: appSpacing.md,
    borderRadius: appRadii.button, backgroundColor: t.canvas, borderWidth: 1, borderColor: 'transparent' },
  art: { width: 54, height: 54, borderRadius: appRadii.control, alignItems: 'center', justifyContent: 'center' },
  initial: { ...appTextStyles.figmaHeading, color: t.violetDeep },
  copy: { flex: 1, gap: appSpacing.xs },
  word: { ...appTextStyles.menuTitle, color: t.ink },
  caption: { ...appTextStyles.figmaCaption, color: t.inkSoft },
  tick: { width: 26, height: 26, borderRadius: appRadii.pill, backgroundColor: t.violetDeep, alignItems: 'center', justifyContent: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm },
  pill: { minHeight: 44, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs, backgroundColor: t.canvas,
    borderRadius: appRadii.pill, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.sm, borderWidth: 1, borderColor: 'transparent' },
  index: { ...appTextStyles.figmaLabel, color: t.violetDeep },
  name: { ...appTextStyles.figmaLabel, color: t.ink, flexShrink: 1 },
  current: { borderColor: t.violetDeep, backgroundColor: t.mintTint },
}));
