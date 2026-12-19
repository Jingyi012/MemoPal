import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useState } from 'react';
import { wordImages } from '../../../../../../shared/assets/wordArt/images';
import { Image, StyleSheet, View } from 'react-native';
import type { LeaderboardEntry } from '../types/leaderboard.types';
import { rankedEntries } from '../utils/leaderboardPodium';

export function LeaderboardStandings({ entries, points, rank, participants }: {
  entries: readonly LeaderboardEntry[]; points: number; rank: number | null; participants: number;
}) {
  const { t } = useTranslation('library');
  const { styles, theme } = useStyles();
  const [limit, setLimit] = useState(10);
  const rows = rankedEntries(entries, rank, points);
  return <View style={styles.card}>
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.heading}>{t('leaderboardStandings')}</Text>
      <Text style={styles.caption}>{t(participants === 1 ? 'boardSingle' : 'boardCount', { count: participants })}</Text>
    </View>
    {!rows.length && <Text style={styles.caption}>{t('leaderboardEmptyBody')}</Text>}
    {rows.slice(0, limit).map((item, index) => <View key={index}>
      {index > 0 && item.rank > rows[index - 1].rank + 1 && <Text style={styles.gap}>···</Text>}
      <View style={[styles.row, styles.entry, item.isCurrentUser && styles.mine]}>
        <View style={[styles.rank, { backgroundColor: [theme.sunTint, theme.skyTint, theme.peachTint][item.rank - 1] ?? theme.canvas }]}>
          {item.rank === 1 ? <Image accessible accessibilityLabel="#1" source={wordImages['1f451']()} style={{ width: 32, height: 32 }} />
            : <Text style={styles.label}>#{item.rank}</Text>}
        </View>
        <Text style={styles.name}>{item.isCurrentUser ? t('leaderboardYou') : item.alias}</Text>
        <Text style={styles.score}>{item.score} {t('leaderboardScoreUnit')}</Text>
      </View>
    </View>)}
    {rows.length > limit && <MemoButton secondary label={t('boardMore')} onPress={() => setLimit(n => n + 10)} />}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  card: { padding: appSpacing.lg, gap: appSpacing.sm, backgroundColor: theme.paper, borderRadius: appRadii.r23 },
  row: { flexDirection: 'row', gap: appSpacing.sm, alignItems: 'center' },
  entry: { padding: appSpacing.sm, borderRadius: appRadii.r15 },
  mine: { backgroundColor: theme.mintTint },
  rank: { minWidth: 42, minHeight: 42, paddingHorizontal: appSpacing.xs, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.r15 },
  heading: { ...appTextStyles.figmaLabel, flex: 1, color: theme.ink },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  name: { ...appTextStyles.figmaLabel, flex: 1, color: theme.ink },
  score: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  gap: { ...appTextStyles.figmaLabel, color: theme.inkSoft, textAlign: 'center' },
}));
