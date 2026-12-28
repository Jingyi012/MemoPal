import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/core/i18n/useTranslation';
import { usePalaceScene } from './usePalaceScenes';
import { useCustomPalaceLocusEditor } from './useCustomPalaceLocusEditor';
import { readCustomPalaceDraft, writeCustomPalaceDraft } from '../services/customPalaceDraft';

type UseCustomPalaceEditorStateOptions = {
  sceneId?: string;
  userId?: string;
  maxLoci: number;
};

export function useCustomPalaceEditorState({ sceneId, userId, maxLoci }: UseCustomPalaceEditorStateOptions) {
  const { t } = useTranslation('palace');
  const sceneQuery = usePalaceScene(sceneId ?? '');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState('');
  const [draftWriteFailed, setDraftWriteFailed] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [hydratedSceneId, setHydratedSceneId] = useState<string | null>(null);
  const [draftHydrated, setDraftHydrated] = useState(Boolean(sceneId));
  const createId = useRef<string | null>(null);
  const locusEditor = useCustomPalaceLocusEditor({
    imageUri,
    maxLoci,
    defaultSpotName: (index) => t('defaultSpotName').replace('{number}', String(index)),
    maxLociMessage: (count) => t('maxLociMessage').replace('{count}', String(count)),
    photoRequiredMessage: t('choosePhotoBeforeSpots'),
  });
  const { loci, setLoci } = locusEditor;

  useEffect(() => {
    const scene = sceneQuery.data;
    if (!scene || hydratedSceneId === scene.id) return;
    setName(scene.name);
    setDescription(scene.description);
    setImageUri(scene.imageUrl);
    setLoci(scene.loci.map((locus) => ({
      id: locus.id,
      position: locus.position,
      name: locus.name,
      description: locus.description ?? undefined,
      xPercent: locus.xPercent,
      yPercent: locus.yPercent,
      radiusPercent: locus.radiusPercent,
    })));
    setHydratedSceneId(scene.id);
  }, [hydratedSceneId, sceneQuery.data, setLoci]);

  useEffect(() => {
    if (sceneId || !userId || draftHydrated) return;
    let active = true;
    void readCustomPalaceDraft(userId).then((draft) => {
      if (!active) return;
      if (draft) {
        createId.current = draft.clientCreateId ?? null;
        setName(draft.name);
        setDescription(draft.description);
        setImageUri(draft.imageUri.startsWith('blob:') ? '' : draft.imageUri);
        setLoci(draft.loci);
        setDraftRestored(true);
      }
      setDraftHydrated(true);
    });
    return () => { active = false; };
  }, [draftHydrated, sceneId, setLoci, userId]);

  useEffect(() => {
    if (sceneId || !userId || !draftHydrated) return;
    const hasDraft = Boolean(name.trim() || description.trim() || imageUri || loci.length);
    if (!hasDraft) return;
    const timer = setTimeout(() => {
      createId.current ??= Crypto.randomUUID();
      void writeCustomPalaceDraft(userId, {
        name, description, imageUri, loci, clientCreateId: createId.current,
      }).then(() => setDraftWriteFailed(false), () => setDraftWriteFailed(true));
    }, 400);
    return () => clearTimeout(timer);
  }, [description, draftHydrated, imageUri, loci, name, sceneId, userId]);

  const ensureClientCreateId = useCallback(() => {
    createId.current ??= Crypto.randomUUID();
    return createId.current;
  }, []);

  return {
    sceneVersion: sceneQuery.data?.version,
    name, setName,
    description, setDescription,
    imageUri, setImageUri,
    draftWriteFailed,
    draftRestored,
    ...locusEditor,
    ensureClientCreateId,
  };
}
