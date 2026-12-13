import { AppText as Text } from '@/components/ui/AppText';
import { AppImage } from '@/components/AppImage';
import { Momo } from '@/components/ui/Momo';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appSpacing, appFontWeightValues, appTextStyles} from '@/theme/designSystem';
import { Check, Plus } from '@/core/icons/lucide';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { Room, Spot, Word } from '../types/guestStarter.types';
import { GuestWordArt } from './GuestStarterArt';
import { roomSpotCenter } from '@/features/palace-scenes/utils/roomSpotPosition';
import { useTranslation } from '@/core/i18n/useTranslation';

export function GuestMemoryRoom({ room, placements, recapNumbers, activeSpot, words, language, onPlace: place, placementPaused = false }: {
  room: Room;
  placements: Readonly<Record<string, string>>;
  recapNumbers?: ReadonlyMap<string, number>;
  activeSpot?: string;
  words?: readonly Word[];
  language?: string;
  onPlace?: (spot: Spot) => void;
  placementPaused?: boolean;
}) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('onboarding');
  const reduceMotion = useMemoReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [showSpots, setShowSpots] = useState(false);
  const pulse = useSharedValue(1);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  useEffect(() => {
    cancelAnimation(pulse);
    pulse.value = reduceMotion ? 1 : withRepeat(withTiming(1.08, { duration: 1000 }), -1, true);
    return () => cancelAnimation(pulse);
  }, [pulse, reduceMotion]);
  const assigned = new Set(Object.values(placements));
  const onPlace = words?.length && words.every(word => placements[word.id]) ? undefined : place;
  return <View style={styles.roomWrapper}>
    <View style={[styles.room, { aspectRatio: room.aspectRatio }]} onLayout={event => {
    const { width, height } = event.nativeEvent.layout;
    setSize(current => current.width === width && current.height === height ? current : { width, height });
  }}>
    <AppImage imageUrl={room.imageUrl} style={StyleSheet.absoluteFillObject} accessible={false} />
    {room.spots.map(spot => {
      const filled = assigned.has(spot.id);
      const active = activeSpot === spot.id;
      const position = size.width && size.height
        ? { left: roomSpotCenter(spot.x, size.width), top: roomSpotCenter(spot.y, size.height) }
        : { left: `${spot.x * 100}%` as const, top: `${spot.y * 100}%` as const };
      const number = recapNumbers?.get(spot.id);
      if (number !== undefined) return <View key={spot.id} style={[styles.hotspot, position]}>
        <View style={[styles.dot, styles.filled]}><Text style={styles.number}>{number}</Text></View>
      </View>;
      const word = filled && words?.find(item => placements[item.id] === spot.id);
      if (word) return <View key={spot.id} pointerEvents="none" accessible accessibilityLabel={spot.name + ' · ' + word.name}
        style={[styles.hotspot, position]}>
        <View style={styles.dot}>
          <GuestWordArt word={word} language={word.languageCode ?? language ?? 'en'} size={25}
            fallback={<Text style={styles.markerFallback}>{(words?.indexOf(word) ?? 0) + 1}</Text>} />
        </View>
      </View>;
      if (!onPlace && !active) return null;
      return <View key={spot.id} pointerEvents={filled && onPlace ? 'none' : 'auto'}
        style={[styles.hotspot, position]}>
        {onPlace ? <Pressable accessibilityRole="button" accessibilityLabel={spot.name} disabled={filled || placementPaused}
          accessibilityState={{ disabled: filled || placementPaused }} onPress={() => onPlace(spot)} style={styles.target}>
          <Animated.View pointerEvents="none" style={[styles.dot, filled && styles.filled, active && styles.active, pulseStyle]}>
            {filled ? <Check size={appIconSizes.mediumPlus} color={theme.onAccent} /> : active ? <Text style={styles.activeLabel}>?</Text> : <Plus size={appIconSizes.large} color={theme.violetDeep} />}
          </Animated.View>
        </Pressable> : <Animated.View style={[styles.dot, styles.active, pulseStyle]}><Text style={styles.activeQuestion}>?</Text></Animated.View>}
      </View>;
    })}
    </View>
    {onPlace ? <>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSpots }} aria-expanded={showSpots} style={styles.listToggle} onPress={() => setShowSpots(value => !value)}>
        <Text style={styles.listToggleText}>{showSpots ? t('guestHideSpotList') : t('guestChooseSpotList')}</Text>
      </Pressable>
      {showSpots ? <View style={styles.spotList}>
        {room.spots.map(spot => {
          const filled = assigned.has(spot.id);
          return <Pressable key={spot.id} accessibilityRole="button" accessibilityState={{ disabled: filled || placementPaused }}
            disabled={filled || placementPaused} onPress={() => onPlace(spot)} style={[styles.spotOption, filled && styles.spotOptionUsed]}>
            <Text style={styles.spotOptionText}>{spot.name}</Text>
            {filled ? <Text style={styles.spotOptionCaption}>{t('guestSpotUsed')}</Text> : <Plus size={appIconSizes.large} color={theme.violetDeep} />}
          </Pressable>;
        })}
      </View> : null}
    </> : null}
  </View>;
}

export function GuestPlacementToken({ word, language, association }: { word: Word; language: string; association?: string }) {
  const { styles } = useStyles();
  return association ? <View style={styles.association}>
    <Momo size={55} mood="excited" />
    <Text accessibilityLiveRegion="polite" style={styles.associationText}>{association}</Text>
  </View> : <View style={styles.token}>
    <GuestWordArt key={word.id} word={word} language={language} size={64} showFallback={false} />
    <View style={styles.copy}><Text style={styles.wordLabel}>{word.name}</Text><Text style={styles.wordMeaning}>{word.meaning}</Text></View>
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  roomWrapper: { width: '100%', gap: appSpacing.sm },
  room: { width: '100%', backgroundColor: theme.roomArtTint, borderRadius: appRadii.hero, overflow: 'hidden', justifyContent: 'center' },
  hotspot: { position: 'absolute', width: 44, height: 44, marginStart: -22, marginTop: -22, alignItems: 'center', justifyContent: 'center' },
  target: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  markerFallback: { ...appTextStyles.figmaCaption, color: theme.ink },
  dot: { width: 30, height: 30, borderRadius: appRadii.r15, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: theme.violetDeep, backgroundColor: theme.paper, boxShadow: '0px 3px 12px rgba(20, 100, 90, 0.22)' },
  filled: { backgroundColor: theme.violetDeep },
  active: { width: 44, height: 44, borderRadius: appRadii.r22, borderColor: theme.onAccent, backgroundColor: theme.sun },
  number: { ...appTextStyles.figmaLabel, color: theme.onAccent },
  activeLabel: { color: theme.onSun, ...appTextStyles.screenTitle, fontWeight: appFontWeightValues.black },
  activeQuestion: { ...appTextStyles.figmaHeading, color: theme.onSun },
  listToggle: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  listToggleText: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  spotList: { gap: appSpacing.xs },
  spotOption: { minHeight: 48, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.sm, borderRadius: appRadii.control, backgroundColor: theme.paper, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: appSpacing.sm },
  spotOptionUsed: { opacity: 0.65 },
  spotOptionText: { ...appTextStyles.figmaLabel, color: theme.ink, flex: 1 },
  spotOptionCaption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  association: { flexDirection: 'row', alignItems: 'center', padding: appSpacing.mdPlus, gap: appSpacing.sm, borderRadius: appRadii.button, backgroundColor: theme.mintTint },
  associationText: { ...appTextStyles.figmaLabel, color: theme.ink, flex: 1 },
  token: { flexDirection: 'row', alignItems: 'center', padding: appSpacing.md, gap: appSpacing.md, borderRadius: appRadii.button, backgroundColor: theme.paper },
  copy: { flex: 1, gap: appSpacing.micro },
  wordLabel: { ...appTextStyles.figmaLabel, color: theme.ink },
  wordMeaning: { ...appTextStyles.figmaBody, color: theme.inkSoft },
}));
