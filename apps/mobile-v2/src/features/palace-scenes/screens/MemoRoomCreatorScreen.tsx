import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { MemoButton, MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { getNumberPegErrorMessage } from '@/features/number-peg/utils/numberPegErrors';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { useFeatureLimits } from '@/features/subscription/hooks/useFeatureLimits';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import * as Crypto from 'expo-crypto';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Camera, Check } from '@/core/icons/lucide';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MemoPalaceAccess } from '../components/MemoPalaceAccess';
import { MemoRoomBoard } from '../components/MemoRoomBoard';
import { MemoRoomCard, memoRoomGrid } from '../components/MemoRoomCard';
import { usePalaceSceneMutations } from '../hooks/usePalaceSceneMutations';
import { usePalaceScenes } from '../hooks/usePalaceScenes';
import type { PalaceScene, PalaceSceneUpsertRequest } from '../types/palaceScene.types';
import { roomRequest } from '../utils/memoRoomRequest';
import { getPalaceLoci, isPalaceSceneUnlocked } from '../utils/palaceCapacity';
import { getPalaceLocusName, getPalaceSceneName } from '../utils/palaceLocalization';
import { roomQualifier } from '../utils/roomQualifier';

export default function MemoRoomCreatorScreen() {
  return <MemoPalaceAccess><RoomCreator /></MemoPalaceAccess>;
}

function RoomCreator() {
  const { theme, styles } = useStyles();
  const router = useRouter();
  const { fromWordList, memoryFolderId, fromWordListRoom, courseId, unitId } = useLocalSearchParams<{ fromWordList?: string; memoryFolderId?: string; fromWordListRoom?: string; courseId?: string; unitId?: string }>();
  const scenes = usePalaceScenes();
  const { user, query: account } = useCurrentUser();
  const connected = useOnline();
  const { limits } = useFeatureLimits();
  const { language, t } = useTranslation('palace');
  const { createCustom } = usePalaceSceneMutations();
  const [name, setName] = useState('');
  const [selection, setSelection] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [preview, setPreview] = useState<{ template: PalaceScene; request: PalaceSceneUpsertRequest }>();
  const [landmark, setLandmark] = useState('');
  const inFlight = useRef(false);
  const focused = useRef(false);
  const accountId = useRef(user?.id);
  accountId.current = user?.id;
  useFocusEffect(useCallback(() => {
    focused.current = true;
    return () => { focused.current = false; };
  }, []));

  const templates = (scenes.data ?? []).filter(scene => scene.isTemplate && scene.status === 'published' && scene.loci.length > 0);
  const available = (scene: PalaceScene) => !!user && !!scene.imageUrl && isPalaceSceneUnlocked(scene, user.level ?? 1, !!user.isPremium);
  const ordered = [...templates.filter(available), ...templates.filter(scene => !available(scene))];
  const selected = ordered.find(scene => scene.id === selection && available(scene)) ?? ordered.find(available);
  const canCreate = limits.customPalaces > 0;
  const back = () => {
    if (inFlight.current) return;
    if (preview) {
      setPreview(undefined);
      createCustom.reset();
    } else if (router.canGoBack()) router.back();
    else router.replace('/palaces');
  };
  function save() {
    if (!connected || !preview || !user || !canCreate || !available(preview.template) || inFlight.current) return;
    inFlight.current = true;
    const userId = user.id;
    void createCustom.mutateAsync(preview.request).then(room => {
      if (!focused.current || accountId.current !== userId) return;
      if (fromWordListRoom === '1' && courseId && unitId) router.dismissTo({ pathname: '/education/word-list-room', params: { courseId, unitId, roomId: room.id } });
      else if (fromWordList === '1' && router.canGoBack()) router.dismissTo({ pathname: '/education/word-list-import', params: { roomId: room.id, ...(memoryFolderId ? { memoryFolderId } : {}) } });
      else router.replace({ pathname: '/palaces/rooms/[sceneId]', params: { sceneId: room.id } });
    }).catch(() => undefined).finally(() => { inFlight.current = false; });
  }

  return <MemoPage title={preview ? preview.request.name : t('roomCreatorTitle')} eyebrow={preview ? t('roomPreviewEyebrow') : t('roomChooseTemplate')} onBack={back}>
    {preview ? <>
      <MemoRoomBoard scene={preview.template} active={landmark} onSelect={setLandmark} markers={getPalaceLoci(preview.template).map(locus => ({
        ...locus, name: getPalaceLocusName(locus, language),
      }))} />
      {landmark ? <Text style={[appTextStyles.figmaLabel, styles.text]}>{getPalaceLocusName(preview.template.loci.find(locus => locus.id === landmark)!, language)}</Text> : null}
      <View style={styles.note}><Check size={appIconSizes.xlarge} color={theme.violetDeep} /><Text style={[appTextStyles.figmaBody, styles.body]}>{t('roomCreatorLandmarksReady', { count: preview.request.loci.length })}</Text></View>
      {createCustom.isError ? <MemoStatus message={getNumberPegErrorMessage(createCustom.error, t('roomCreatorSaveError'))} /> : null}
      {canCreate ? <MemoButton disabled={!connected || createCustom.isPending} label={!connected ? (language === 'zh' ? '联网后保存' : 'Connect to save') : createCustom.isPending ? t('roomCreatorSaving') : t('roomCreatorSave')} onPress={save} /> : <>
        <MemoStatus message={t('roomCreatorTemplateOnly')} />
        <MemoButton label={t('roomCreatorSeePremium')} onPress={() => router.push('/premium')} />
      </>}
      <MemoButton secondary disabled={createCustom.isPending} label={t('roomCreatorEditName')} onPress={back} />
    </> : <>
      <Text accessibilityRole="header" style={[appTextStyles.figmaHeading, styles.text]}>{t('roomChooseTemplateHeading')}</Text>
      <Text style={[appTextStyles.figmaBody, styles.body]}>{t('roomTemplateHint')}</Text>
      <QueryNotice sources={[scenes, account]} loading={t('roomCreatorLoadingTemplates')} error={t('roomCreatorTemplatesError')} />
      {scenes.isSuccess && !templates.length ?
          <MemoStatus message={t('roomCreatorNoTemplates')} /> : null}
      <View style={memoRoomGrid.grid}>{(showAll ? ordered : ordered.slice(0, 4)).map(scene => {
        const locked = !available(scene);
        const qualifier = roomQualifier(scene, ordered, language);
        const detail = locked ? (scene.isPremium && !user?.isPremium ? t('roomCreatorPremiumRoom') : t('roomCreatorUnlockLevel', { level: scene.unlockLevel })) : t('roomCreatorLandmarks', { count: scene.loci.length });
        return <MemoRoomCard key={scene.id} scene={scene} name={getPalaceSceneName(scene, language)} selected={selected?.id === scene.id} compact
          detail={qualifier.key === 'roomCreatorStarterTemplate' && !locked ? t('roomCreatorStarterTemplate') + ' · ' + detail : qualifier.number ? `#${qualifier.number} · ${detail}` : detail}
          locked={locked} disabled={locked} onPress={() => setSelection(scene.id)} />;
      })}</View>
      {ordered.length > 4 ? <MemoButton secondary label={showAll ? t('roomCreatorShowFewer') : t('roomCreatorMore')} onPress={() => {
        if (showAll && !ordered.slice(0, 4).some(scene => scene.id === selection)) setSelection('');
        setShowAll(!showAll);
      }} /> : null}
      {selected && available(selected) ? <>
        {selected.description?.trim() ? <Text style={[appTextStyles.figmaBody, styles.body]}>{selected.description}</Text> : null}
        <Text style={[appTextStyles.figmaLabel, styles.text]}>{t('roomName')}</Text>
        <AppTextInput accessibilityLabel={t('roomName')} placeholder={`${t('roomName')} · ${getPalaceSceneName(selected, language)}`}
          value={name} onChangeText={setName} maxLength={200} style={styles.field} />
        <View style={styles.note}><Check size={appIconSizes.xlarge} color={theme.violetDeep} /><Text style={[appTextStyles.figmaBody, styles.body]}>{t('roomCreatorLandmarksSelected', { count: selected.loci.length })}</Text></View>
        <MemoButton label={canCreate ? t('roomCreatorPreviewSave') : t('roomCreatorPreview')} disabled={!name.trim()} onPress={() => {
          setLandmark('');
          setPreview({ template: selected, request: roomRequest(selected, name, Crypto.randomUUID()) });
        }} />
      </> : null}
      <MemoMenuRow icon={Camera} title={t('roomOwnPhoto')} onPress={() => router.push({ pathname: '/palaces/create-custom', params: fromWordListRoom === '1' && courseId && unitId ? { fromWordListRoom: '1', courseId, unitId } : fromWordList === '1' ? { fromWordList: '1', ...(memoryFolderId ? { memoryFolderId } : {}) } : {} })} />
    </>}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  text: { color: theme.ink },
  body: { color: theme.inkSoft },
  note: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smPlus, padding: appSpacing.mdPlus, borderRadius: appRadii.largeControl, backgroundColor: theme.mintTint },
  field: { minHeight: 50, paddingHorizontal: appSpacing.md, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.paper, borderRadius: appRadii.r15, color: theme.ink },
}));
