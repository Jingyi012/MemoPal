import { StarterPracticeGame } from '@/features/onboarding/components/GuestWordActivities';
import { MemoLessonDiscovery } from './MemoLessonDiscovery';

type DiscoveryProps = Parameters<typeof MemoLessonDiscovery>[0];
type GameProps = Parameters<typeof StarterPracticeGame>[0];

/** The course owns persistence and navigation; both course types share the visible lesson stages. */
export function MemoLessonStages({ discovery, game }: {
  discovery: DiscoveryProps;
  game?: GameProps;
}) {
  if (game) return <StarterPracticeGame {...game} />;
  return <MemoLessonDiscovery {...discovery} />;
}
