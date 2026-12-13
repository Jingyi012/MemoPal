import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { View } from 'react-native';
import type { Room } from '../types/guestStarter.types';
import { GuestMemoryRoom } from './GuestMemoryRoom';
import { GuestActivityHeading } from './GuestStarterFrame';

export function LessonRoomIntro({ room, placements, reviewing }: {
  room: Room;
  placements: Readonly<Record<string, string>>;
  reviewing?: boolean;
}) {
  const { t, language } = useTranslation('onboarding');
  const recall = language === 'zh' ? '看着地标，试着想起藏在那里的词。' : 'Look at each landmark and recall the word you left there.';
  return <>
    <GuestActivityHeading label={t('guestMemoryRoom')} title={room.name} subtitle={reviewing ? recall : t('guestRoomHint')} />
    <GuestMemoryRoom room={room} placements={placements} />
    <View style={{ alignItems: 'center' }}><Momo size={86} mood="excited" /></View>
  </>;
}
