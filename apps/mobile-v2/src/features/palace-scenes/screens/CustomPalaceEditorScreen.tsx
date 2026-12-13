import { AppText as Text } from '@/components/ui/AppText';
import { type AppTextInputRef } from '@/components/ui/AppTextInput';
import {appIconSizes, appArtworkSizes, appLayout, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppImage } from '@/components/AppImage';
import { MemoButton } from '@/components/ui/MemoPage';
import { CommonHeader } from '@/components/CommonHeader';
import { useFeatureLimits } from '@/features/subscription/hooks/useFeatureLimits';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { useCustomPalaceSave } from '@/features/palace-scenes/hooks/useCustomPalaceSave';
import { useCustomPalaceEditorState } from '@/features/palace-scenes/hooks/useCustomPalaceEditorState';
import { usePalaceKeyboardFocus } from '@/features/palace-scenes/hooks/usePalaceKeyboardFocus';
import { CustomPalaceLocusStep } from '@/features/palace-scenes/components/CustomPalaceLocusStep';
import { CustomPalaceDetailsStep } from '@/features/palace-scenes/components/CustomPalaceDetailsStep';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { firstParam } from '@/features/memory-composer/utils/composerParams';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, LockKeyhole } from '@/core/icons/lucide';
import { GestureDetector } from 'react-native-gesture-handler';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

export default function CustomPalaceEditorScreen() {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('palace');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ sceneId?: string | string[]; fromWordList?: string | string[]; memoryFolderId?: string | string[]; fromWordListRoom?: string | string[]; courseId?: string | string[]; unitId?: string | string[] }>();
  const sceneId = firstParam(params.sceneId);
  const { user } = useCurrentUser();
  const { limits } = useFeatureLimits();
  const maxLoci = Math.max(1, limits.customLocationsPerPalace);
  const editor = useCustomPalaceEditorState({ sceneId, userId: user?.id, maxLoci });
  const palaceSave = useCustomPalaceSave({ sceneId, userId: user?.id });
  const {
    sceneVersion, name, setName, description, setDescription, imageUri, setImageUri,
    draftWriteFailed, draftRestored, ensureClientCreateId,
    loci, setLoci, selectedIndex, setSelectedIndex, setCanvasSize, markerTouchActive,
    canvasRef, scrollGesture, placeLocus, addLocus, removeLocus, localizedSpotName,
    startLocusDrag, moveLocusDrag, endLocusDrag,
  } = editor;
  const [message, setMessage] = useState<string | null>(null);
  const [editorStep, setEditorStep] = useState(1);
  const locusInputRefs = useRef<(AppTextInputRef | null)[]>([]);
  const { scrollRef: scrollViewRef, scrollOffsetRef, keyboardInset, handleInputFocus } = usePalaceKeyboardFocus();
  const keyboardVisible = keyboardInset > 0;

  useEffect(() => {
    if (draftRestored) setMessage(t('draftRestored'));
  }, [draftRestored, t]);

  const canCreate = limits.customPalaces > 0;
  const canSave = canCreate || Boolean(sceneId);
  const isSaving = palaceSave.isSaving;

  const goToStep = (step: number) => {
    Keyboard.dismiss();
    setMessage(null);
    setEditorStep(step);
    scrollOffsetRef.current = 0;
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  };

  const leave = () => {
    if (palaceSave.isSavingRef.current) return;
    if (router.canGoBack()) router.back();
    else router.replace('/palaces');
  };

  const chooseImage = async () => {
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setMessage(t('photoAccessNeeded'));
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.82,
        aspect: [16, 10],
        base64: Platform.OS === 'web',
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.uri) return;
      if (Platform.OS === 'web' && asset.base64 && asset.mimeType) {
        setImageUri(`data:${asset.mimeType};base64,${asset.base64}`);
        if (asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri);
      } else {
        setImageUri(asset.uri);
      }
      setMessage(null);
    } catch {
      setMessage(t('photoPickerError'));
    }
  };

  const placeLocusOnCanvas = (event: Parameters<typeof placeLocus>[0]) => {
    const nextMessage = placeLocus(event);
    if (nextMessage !== undefined) setMessage(nextMessage);
  };

  const addLocusWithFeedback = () => setMessage(addLocus());

  const save = async () => {
    if (palaceSave.isSavingRef.current) return;
    if (!canSave) {
      router.push('/premium' as Href);
      return;
    }
    if (!name.trim()) return setMessage(t('givePalaceName'));
    if (!imageUri) return setMessage(t('choosePalacePhoto'));
    if (!loci.length) return setMessage(t('addMemorableSpot'));
    if (loci.some(locus => !Number.isFinite(locus.xPercent) || !Number.isFinite(locus.yPercent))) {
      return setMessage(t('invalidLocusPosition'));
    }

    setMessage(null);
    try {
      const result = await palaceSave.save({
        name,
        description,
        imageUri,
        loci,
        sceneVersion,
        clientCreateId: sceneId ? undefined : ensureClientCreateId(),
        onImageUploaded: setImageUri,
      });
      if (!result) return;
      const { scene } = result;
      if (sceneId) {
        if (router.canGoBack()) router.back();
        else router.replace({ pathname: '/palaces/rooms/[sceneId]', params: { sceneId } });
        return;
      }
      const courseId = firstParam(params.courseId);
      const unitId = firstParam(params.unitId);
      if (firstParam(params.fromWordListRoom) === '1' && courseId && unitId) {
        router.dismissTo({ pathname: '/education/word-list-room', params: { courseId, unitId, roomId: scene.id } });
      } else if (firstParam(params.fromWordList) === '1') {
        const memoryFolderId = firstParam(params.memoryFolderId);
        router.dismissTo({ pathname: '/education/word-list-import', params: { roomId: scene.id, ...(memoryFolderId ? { memoryFolderId } : {}) } });
      } else {
        router.replace({ pathname: '/palaces/rooms/[sceneId]', params: { sceneId: scene.id } });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('couldNotSave'));
    }
  };

  const getCanvasModeLabel = () => {
    if (selectedIndex === loci.length) return t('addingLocusMode');
    if (selectedIndex !== null) {
      return t('movingLocusMode').replace('{number}', String(selectedIndex + 1));
    }
    return t('selectMarkerToMove');
  };

  const getSaveButtonLabel = () => {
    if (palaceSave.isUploading) return t('uploadingImage');
    if (isSaving) return t('saving');
    if (!canSave) return t('unlockCustomPalaces');
    return sceneId ? t('savePalaceChanges') : t('savePalace');
  };

  const notice = message ? <View style={styles.messageCard} accessibilityLiveRegion="polite">
    <Text style={styles.messageText}>{message}</Text>
  </View> : null;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.page}>
      <CommonHeader
        description={t('customEditorStepProgress', { step: editorStep })}
        title={sceneId ? t('tune') : t('createPhotoRoom')}
        backAction={leave}
        backAccessibilityLabel={t('back')}
      />
      <GestureDetector gesture={scrollGesture}>
        <ScrollView
          ref={scrollViewRef}
          scrollEnabled={!markerTouchActive}
          contentContainerStyle={[styles.content, editorStep === 3 && styles.contentWithDock]}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          onScroll={(event) => { scrollOffsetRef.current = event.nativeEvent.contentOffset.y; }}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}>
        <View style={styles.privacyCard}>
          <LockKeyhole size={appIconSizes.xlarge} color={theme.violetDeep} />
          <View style={styles.flex}>
            <Text style={styles.privacyTitle}>{t('privateDefault')}</Text>
            <Text style={styles.privacyBody}>
              {t('customPrivacyBody')}
            </Text>
          </View>
        </View>

        <View style={styles.workflowCard}>
          {[t('namePalace'), t('sceneImage'), t('setupLoci')].map((step, index) => (
            <View key={step} style={styles.workflowStep} accessible accessibilityLabel={step}
              accessibilityState={{ selected: index + 1 === editorStep }}>
              <View style={[styles.workflowNumber, index + 1 === editorStep && styles.workflowNumberActive]}>
                <Text style={[styles.workflowNumberText, index + 1 === editorStep && styles.workflowNumberTextActive]}>{index + 1}</Text>
              </View>
              <Text style={[styles.workflowLabel, index + 1 === editorStep && styles.workflowLabelActive]}>{step}</Text>
            </View>
          ))}
        </View>
        {draftWriteFailed ? <Text accessibilityLiveRegion="polite" style={styles.helper}>
          {t('draftUnavailable')}
        </Text> : null}

        {!canSave ? (
          <View style={styles.upgradeCard}>
            <View style={styles.upgradeIcon}>
              <Text style={styles.upgradeEmoji}>👑</Text>
            </View>
            <Text style={styles.upgradeTitle}>{t('customPremium')}</Text>
            <Text style={styles.upgradeBody}>
              {t('customPremiumBody')}
            </Text>
            <AnimatedPressable
              onPress={() => router.push('/premium' as Href)}
              style={styles.upgradeButton}>
              <Text style={styles.upgradeButtonText}>{t('seePremium')}</Text>
            </AnimatedPressable>
          </View>
        ) : null}

        {editorStep === 1 ? <CustomPalaceDetailsStep
          name={name}
          description={description}
          onNameChange={setName}
          onDescriptionChange={setDescription}
          onContinue={() => goToStep(2)}
        /> : null}

        {editorStep === 2 ? <View style={styles.stepPanel}>
          <Text accessibilityRole="header" style={styles.panelTitle}>{t('sceneImage')}</Text>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={imageUri ? t('replacePhoto') : t('choosePhoto')}
            onPress={chooseImage}
            style={styles.imageButton}>
            {imageUri ? (
              <View pointerEvents="none" style={styles.imagePreviewWrap}>
                <AppImage source={{ uri: imageUri }} style={styles.imagePreview} />
                <View style={styles.imagePreviewShade} />
                <View style={styles.imageReplacePill}>
                  <Text style={styles.imageReplaceText}>{t('replacePhoto')}</Text>
                </View>
              </View>
            ) : (
              <>
                <Camera size={29} color={theme.violetDeep} />
                <Text style={styles.imageButtonTitle}>{t('choosePhoto')}</Text>
                <Text style={styles.imageButtonBody}>
                  {t('customPhotoHint')}
                </Text>
              </>
            )}
          </AnimatedPressable>
          <View style={styles.stepActions}>
            <View style={styles.rowAction}><MemoButton secondary label={t('back')} onPress={() => goToStep(1)} /></View>
            <View style={styles.rowAction}><MemoButton disabled={!imageUri} label={t('continue')} onPress={() => goToStep(3)} /></View>
          </View>
        </View> : null}

        {editorStep === 3 ? <CustomPalaceLocusStep
          imageUri={imageUri}
          loci={loci}
          maxLoci={maxLoci}
          selectedIndex={selectedIndex}
          canvasRef={canvasRef}
          scrollGesture={scrollGesture}
          locusInputRefs={locusInputRefs}
          canvasModeLabel={getCanvasModeLabel()}
          headingLabel={t('setupLoci')}
          headingHint={t('customLocusHelper')}
          backLabel={t('back')}
          addLocusLabel={t('addLocus')}
          tapSpotLabel={t('tapSpotToPlace')}
          spotNameLabel={t('spotName')}
          removeLocusLabel={index => `${t('removeAccessibility')} ${t('locusLabel')} ${index + 1}`}
          locusAccessibilityLabel={(name, index) => t('dragLocusAccessibility')
            .replace('{number}', String(index + 1))
            .replace('{name}', localizedSpotName(name, index))}
          emptyCanvasLabel={t('lociOnPhoto')}
          locusName={index => localizedSpotName(loci[index]?.name ?? '', index)}
          onBack={() => goToStep(2)}
          onAddLocus={addLocusWithFeedback}
          onPlaceLocus={placeLocusOnCanvas}
          onCanvasLayout={(width, height) => setCanvasSize({ width, height })}
          onSelectLocus={setSelectedIndex}
          onDragStart={startLocusDrag}
          onDrag={moveLocusDrag}
          onDragEnd={endLocusDrag}
          onLocusNameChange={(index, value) => setLoci(current => current.map((entry, entryIndex) =>
            entryIndex === index ? { ...entry, name: value } : entry))}
          onLocusFocus={(index, input) => {
            handleInputFocus(input);
            setSelectedIndex(index);
          }}
          onLocusBlur={() => handleInputFocus(null)}
          onRemoveLocus={removeLocus}
        /> : null}
        {editorStep !== 3 || keyboardVisible ? notice : null}
        </ScrollView>
      </GestureDetector>
      {editorStep === 3 && !keyboardVisible ? (
        <View style={[styles.bottomDock, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {notice}
          <MemoButton
            disabled={isSaving}
            label={getSaveButtonLabel()}
            onPress={() => void save()}
          />
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.canvas },
  content: { paddingHorizontal: appLayout.pageGutter, paddingTop: appSpacing.lgPlus, paddingBottom: 44 },
  contentWithDock: { paddingBottom: appLayout.bottomDockContentInset },
  flex: { flex: 1 },
  stepPanel: { marginTop: appSpacing.xs },
  privacyCard: {
    flexDirection: 'row',
    gap: appSpacing.compact,
    borderRadius: appRadii.control,
    borderWidth: 1.5,
    borderColor: theme.mintLine,
    backgroundColor: theme.mintTint,
    padding: appSpacing.mdPlus,
  },
  privacyTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
  privacyBody: {
    color: theme.inkSoft,
    fontFamily: typography.bodyBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    marginTop: appSpacing.microPlus,
  },
  workflowCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: appSpacing.md, paddingVertical: appSpacing.microPlus },
  workflowStep: { alignItems: 'center', flex: 1, gap: appSpacing.fine },
  workflowNumber: { width: 25, height: 25, borderRadius: appRadii.control, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.canvas, borderWidth: 1.5, borderColor: theme.line },
  workflowNumberActive: { backgroundColor: theme.violetDeep, borderColor: theme.violetDeep },
  workflowNumberText: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  workflowNumberTextActive: { color: theme.onAccent },
  workflowLabel: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, textAlign: 'center' },
  workflowLabelActive: { color: theme.violetDeep },
  panelTitle: {
    color: theme.ink,
    ...appTextStyles.sectionTitle,
    marginTop: appSpacing.md,
    marginBottom: appSpacing.sm,
  },
  stepActions: { flexDirection: 'row', gap: appSpacing.compact, marginTop: appSpacing.lg },
  rowAction: { flex: 1 },
  upgradeCard: {
    marginTop: appSpacing.comfortable,
    borderRadius: appRadii.r19,
    borderWidth: 1.5,
    borderColor: theme.sunLine,
    backgroundColor: theme.sunTint,
    padding: appSpacing.lgTight,
    alignItems: 'center',
  },
  upgradeIcon: {
    width: 42,
    height: 42,
    borderRadius: appRadii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeEmoji: { fontSize: appArtworkSizes.tiny },
  upgradeTitle: {
    color: theme.ink,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaLabel.fontSize,
    textAlign: 'center',
    marginTop: appSpacing.sm,
  },
  upgradeBody: {
    color: theme.inkSoft,
    fontFamily: typography.bodyBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    textAlign: 'center',
    marginTop: appSpacing.microPlus,
  },
  upgradeButton: {
    minHeight: 44,
    borderRadius: appRadii.r11,
    backgroundColor: theme.violetDeep,
    paddingHorizontal: appSpacing.lgTight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: appSpacing.mdTight,
  },
  upgradeButtonText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  imageButton: {
    width: '100%',
    height: 185,
    borderRadius: appRadii.card,
    borderWidth: 2,
    borderColor: theme.line,
    borderStyle: 'dashed',
    backgroundColor: theme.mintTint,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imagePreview: { ...StyleSheet.absoluteFillObject },
  imagePreviewWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'flex-end' },
  imagePreviewShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(28, 24, 50, 0.12)' },
  imageReplacePill: {
    marginBottom: appSpacing.md,
    paddingHorizontal: appSpacing.mdPlus,
    paddingVertical: appSpacing.sm,
    borderRadius: appRadii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  imageReplaceText: { color: theme.night, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  imageButtonTitle: {
    color: theme.violetDeep,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaLabel.fontSize,
    marginTop: appSpacing.smPlus,
  },
  imageButtonBody: {
    color: theme.inkSoft,
    fontFamily: typography.bodyBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    marginTop: appSpacing.microPlus,
  },
  helper: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
  messageCard: {
    marginTop: appSpacing.mdPlus,
    borderRadius: appRadii.control,
    borderWidth: 1.5,
    borderColor: theme.berryLine,
    backgroundColor: theme.berryTint,
    padding: appSpacing.md,
  },
  messageText: {
    color: theme.berryDeep,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    textAlign: 'center',
  },
  bottomDock: { gap: appSpacing.compact, backgroundColor: theme.canvas, borderTopColor: theme.line, borderTopWidth: 1, paddingHorizontal: appLayout.pageGutter, paddingTop: appSpacing.compact },
}));
