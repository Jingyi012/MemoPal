import { starterCue } from '@/features/palace-scenes/utils/roomAssociation';
import { GuestMemoryRoom } from './GuestMemoryRoom';
import { AppText as Text } from '@/components/ui/AppText';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { StyleSheet, View } from 'react-native';
import type { RoomPractice } from '../utils/guestStarter';
import { GuestActivityHeading } from './GuestStarterFrame';
import { GuestWordArt } from './GuestStarterArt';

export function RoomPlacementRecap({ starter, placements, score, total }: {
  starter: RoomPractice;
  placements: Readonly<Record<string, string>>;
  score: number;
  total: number;
}) {
  const { t, language } = useTranslation('onboarding');
  const { styles } = useStyles();
  const { course, lesson, room } = starter;
  return <>
    <GuestActivityHeading label={t('guestRecall') + ' · ' + score + '/' + total} title={room.name}
      subtitle={lesson.title} />
    <GuestMemoryRoom room={room} placements={placements}
      recapNumbers={new Map(lesson.words.map((word, index) => [placements[word.id], index + 1]))} />
    {lesson.words.map((word, index) => {
      const spot = room.spots.find(item => item.id === placements[word.id]);
      if (!spot) return null;
      return <View key={word.id} style={styles.row}>
        <GuestWordArt word={word} language={word.languageCode ?? course.language} size={56} showFallback={false} />
        <View style={styles.copy}>
          <Text style={styles.title}>{index + 1}. {word.name} → {spot.name}</Text>
          <Text style={styles.story}>{starterCue(spot.story, word.name, spot.name, language)}</Text>
        </View>
      </View>;
    })}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, padding: appSpacing.md, backgroundColor: theme.paper, borderRadius: appRadii.r21 },
  copy: { flex: 1, gap: appSpacing.xs },
  title: { ...appTextStyles.figmaLabel, color: theme.ink },
  story: { ...appTextStyles.figmaBody, color: theme.inkSoft },
}));
