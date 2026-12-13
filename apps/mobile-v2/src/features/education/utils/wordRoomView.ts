import type { Room } from '@/features/onboarding/types/guestStarter.types';
import type { PalaceScene } from '@/features/palace-scenes/types/palaceScene.types';
import { getPalaceLoci, palaceSceneAspectRatio } from '@/features/palace-scenes/utils/palaceCapacity';
import { getPalaceLocusName, getPalaceSceneName } from '@/features/palace-scenes/utils/palaceLocalization';

export function wordRoomView(scene: PalaceScene, language: string): Room {
  return { id: scene.id, palaceSceneId: scene.id, name: getPalaceSceneName(scene, language), imageUrl: scene.imageUrl,
    aspectRatio: palaceSceneAspectRatio(scene.id), spots: getPalaceLoci(scene).map(locus => ({
      id: locus.id, name: getPalaceLocusName(locus, language), x: locus.xPercent / 100, y: locus.yPercent / 100, story: '',
    })) };
}
