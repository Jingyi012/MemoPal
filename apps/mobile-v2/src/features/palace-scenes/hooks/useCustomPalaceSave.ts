import { useRef, useState } from 'react';
import { mediaApi } from '@/core/api/media';
import { clearCustomPalaceDraft } from '@/features/palace-scenes/services/customPalaceDraft';
import type { PalaceLocusInput } from '@/features/palace-scenes/types/palaceScene.types';
import { buildCustomPalaceRequest } from '@/features/palace-scenes/utils/customPalaceSave';
import { usePalaceSceneMutations } from './usePalaceSceneMutations';

type SaveCustomPalaceInput = {
  name: string;
  description: string;
  imageUri: string;
  loci: PalaceLocusInput[];
  sceneVersion?: number;
  clientCreateId?: string;
  onImageUploaded: (imageUrl: string) => void;
};

export function useCustomPalaceSave({ sceneId, userId }: { sceneId?: string; userId?: string }) {
  const { createCustom, updateCustom } = usePalaceSceneMutations();
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingRequest, setIsSavingRequest] = useState(false);
  const saveInFlight = useRef(false);
  const isSaving = isSavingRequest || isUploading || createCustom.isPending || updateCustom.isPending;

  const save = async (input: SaveCustomPalaceInput) => {
    if (saveInFlight.current) return null;
    saveInFlight.current = true;
    setIsSavingRequest(true);

    try {
      let imageUrl = input.imageUri;
      if (/^(file:|content:|blob:|data:)/i.test(imageUrl)) {
        const fileName = /^(blob:|data:)/i.test(imageUrl)
          ? 'palace.jpg'
          : imageUrl.split('/').pop() || 'palace.jpg';
        setIsUploading(true);
        try {
          imageUrl = await mediaApi.uploadImage(imageUrl, fileName, 'palace');
          input.onImageUploaded(imageUrl);
        } finally {
          setIsUploading(false);
        }
      }

      const request = buildCustomPalaceRequest({
        ...input,
        sceneId,
        imageUrl,
      });

      const scene = sceneId
        ? await updateCustom.mutateAsync({ sceneId, request })
        : await createCustom.mutateAsync(request);

      if (userId && !sceneId) await clearCustomPalaceDraft(userId).catch(() => undefined);
      return { scene, imageUrl };
    } finally {
      saveInFlight.current = false;
      setIsUploading(false);
      setIsSavingRequest(false);
    }
  };

  return { isSaving, isUploading, isSavingRef: saveInFlight, save };
}
