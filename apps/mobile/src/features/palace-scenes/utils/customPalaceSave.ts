import type { PalaceLocusInput, PalaceSceneUpsertRequest } from '@/features/palace-scenes/types/palaceScene.types';

type BuildCustomPalaceRequestInput = {
  sceneId?: string;
  name: string;
  description: string;
  imageUrl: string;
  loci: PalaceLocusInput[];
  sceneVersion?: number;
  clientCreateId?: string;
};

export function buildCustomPalaceRequest({
  sceneId,
  name,
  description,
  imageUrl,
  loci,
  sceneVersion,
  clientCreateId,
}: BuildCustomPalaceRequestInput): PalaceSceneUpsertRequest {
  return {
    name: name.trim(),
    description: description.trim(),
    imageUrl,
    status: 'published',
    isPremium: false,
    loci,
    ...(sceneId ? { expectedVersion: sceneVersion } : { clientCreateId }),
  };
}
