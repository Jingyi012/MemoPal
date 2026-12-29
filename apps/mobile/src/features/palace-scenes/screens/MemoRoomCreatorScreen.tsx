import { UNLIMITED_ROOMS } from '@/core/settings/roomLimits';
import { RoomQuota, canAddRoom } from '../components/RoomQuota';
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
import { BackHandler, StyleSheet, View } from 'react-native';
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
  const access = useFeatureLimits();
  const { limits } = access;
  const { language, t } = useTranslation('palace');
  const { createCustom } = usePalaceSceneMutations();
  const [name, setName] = useState('');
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
  const canCreate = canAddRoom(access);
  const resetCreate = createCustom.reset;
  const back = useCallback(() => {
    if (inFlight.current) return;
    if (preview) {
      setPreview(undefined);
      resetCreate();
    } else if (router.canGoBack()) router.back();
    else router.replace('/education/memory-collection');
  }, [preview, resetCreate, router]);
  useFocusEffect(useCallback(() => {
    if (!preview) return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => handler.remove();
  }, [preview, back]));

  function save() {
    if (!connected || !name.trim() || !preview || !user || !canCreate || !available(preview.template) || inFlight.current) return;
    inFlight.current = true;
    const userId = user.id;
    void createCustom.mutateAsync({ ...preview.request, name: name.trim() }).then(room => {
      if (!focused.current || accountId.current !== userId) return;
      if (fromWordListRoom === '1' && courseId && unitId) router.dismissTo({ pathname: '/education/word-list-room', params: { courseId, unitId, roomId: room.id } });
      else if (fromWordList === '1' && router.canGoBack()) router.dismissTo({ pathname: '/education/word-list-import', params: { roomId: room.id, ...(memoryFolderId ? { memoryFolderId } : {}) } });
      else router.replace({ pathname: '/palaces/rooms/[sceneId]', params: { sceneId: room.id } });
    }).catch(() => undefined).finally(() => { inFlight.current = false; });
  }

  const zh = language === 'zh';
  if (!canCreate && !createCustom.isPending) return <RoomQuota access={access} back={() => router.back()} />;
  const tooMany = preview && preview.request.loci.length > limits.customLocationsPerPalace;
  const footer = preview && (tooMany ? null :
    <MemoButton disabled={!connected || !name.trim() || createCustom.isPending || !available(preview.template)}
      label={!connected ? (zh ? '联网后保存' : 'Connect to save') : createCustom.isPending ? t('roomCreatorSaving') : t('roomCreatorSave')} onPress={save} />);

  return <MemoPage title={preview ? t('roomCreatorPreview') : t('roomCreatorTitle')}
    eyebrow={preview ? '2 / 2 · ' + getPalaceSceneName(preview.template, language) : '1 / 2 · ' + t('roomChooseTemplate')}
    key={preview ? 'preview' : 'choose'} onBack={back} footer={footer}>
    {preview ? <>
      <MemoRoomBoard scene={preview.template} active={landmark} onSelect={setLandmark} markers={getPalaceLoci(preview.template).map(locus => ({
        ...locus, name: getPalaceLocusName(locus, language),
      }))} />
      {landmark ? <Text style={[appTextStyles.figmaLabel, styles.text]}>{getPalaceLocusName(preview.template.loci.find(locus => locus.id === landmark)!, language)}</Text> : null}
      <View style={styles.note}><Check size={appIconSizes.xlarge} color={theme.violetDeep} /><Text style={[appTextStyles.figmaBody, styles.body]}>{t('roomCreatorLandmarksReady', { count: preview.request.loci.length })}</Text></View>
      {createCustom.isError ? <MemoStatus message={getNumberPegErrorMessage(createCustom.error, t('roomCreatorSaveError'))} /> : null}
      {tooMany ? <>
        <MemoStatus message={zh ? `每间房可用 ${limits.customLocationsPerPalace} 个记忆点，请选择较小的模板。` : `Choose a template with up to ${limits.customLocationsPerPalace} landmarks.`} />
        {!limits.isPremium && (limits.roomAllowance?.premiumLandmarks ?? 0) >= preview.request.loci.length &&
          <MemoButton secondary label={t('roomCreatorSeePremium')} onPress={() => router.push('/premium')} />}
      </> : <>
        <Text style={[appTextStyles.figmaLabel, styles.text]}>{t('roomName')}</Text>
        <AppTextInput accessibilityLabel={t('roomName')} placeholder={t('roomName')} value={name}
          editable={!createCustom.isPending} onChangeText={setName} maxLength={200} style={styles.field} />
      </>}
    </> : <>
      {limits.customPalaces !== UNLIMITED_ROOMS && limits.roomAllowance && <Text style={[appTextStyles.figmaCaption, styles.body]}>{zh ? '已用自建房间' : 'Custom rooms used'} · {limits.roomAllowance.used}/{limits.customPalaces}</Text>}
      <MemoMenuRow icon={Camera} title={t('roomOwnPhoto')} onPress={() => router.push({ pathname: '/palaces/create-custom', params: fromWordListRoom === '1' && courseId && unitId ? { fromWordListRoom: '1', courseId, unitId } : fromWordList === '1' ? { fromWordList: '1', ...(memoryFolderId ? { memoryFolderId } : {}) } : {} })} />
      <Text accessibilityRole="header" style={[appTextStyles.figmaHeading, styles.text]}>{t('roomStartTemplate')}</Text>
      <QueryNotice sources={[scenes, account]} loading={t('roomCreatorLoadingTemplates')} error={t('roomCreatorTemplatesError')} />
      {scenes.isSuccess && !templates.length ?
          <MemoStatus message={t('roomCreatorNoTemplates')} /> : null}
      <View style={memoRoomGrid.grid}>{ordered.map(scene => {
        const locked = !available(scene);
        const qualifier = roomQualifier(scene, ordered, language);
        const detail = locked ? (scene.isPremium && !user?.isPremium ? t('roomCreatorPremiumRoom') : t('roomCreatorUnlockLevel', { level: scene.unlockLevel })) : t('roomCreatorLandmarks', { count: scene.loci.length });
        return <MemoRoomCard key={scene.id} scene={scene} name={getPalaceSceneName(scene, language)} compact
          detail={qualifier.key === 'roomCreatorStarterTemplate' && !locked ? t('roomCreatorStarterTemplate') + ' · ' + detail : qualifier.number ? `#${qualifier.number} · ${detail}` : detail}
          locked={locked} disabled={locked && !(scene.isPremium && !user?.isPremium)} onPress={() => {
            if (scene.isPremium && !user?.isPremium) return router.push('/premium');
            if (!available(scene)) return;
            const initialName = getPalaceSceneName(scene, language);
            setName(initialName);
            setLandmark('');
            setPreview({ template: scene, request: roomRequest(scene, initialName, Crypto.randomUUID()) });
          }} />;
      })}</View>
    </>}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  text: { color: theme.ink },
  body: { color: theme.inkSoft },
  note: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smPlus, padding: appSpacing.mdPlus, borderRadius: appRadii.largeControl, backgroundColor: theme.mintTint },
  field: { minHeight: 50, paddingHorizontal: appSpacing.md, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.paper, borderRadius: appRadii.r15, color: theme.ink },
}));
