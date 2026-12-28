import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { AppButton } from '@/components/ui/AppButton';
import AnimatedPressable from '@/components/AnimatedPressable';
import CustomBottomSheetModal from '@/components/CustomBottomSheetModal';
import { useTranslation } from '@/core/i18n/useTranslation';
import { typography } from '@/theme/typography';
import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { LinearGradient } from 'expo-linear-gradient';
import { Clock3 } from '@/core/icons';
import React, { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeViewGestureHandler } from 'react-native-gesture-handler';

interface ReviewScheduleSheetProps {
  currentTime: string;
  onSave: (time: string) => void | Promise<void>;
  onDismiss: () => void;
}

type Ref = BottomSheetModal;
const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const WHEEL_PADDING = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);

const QUICK_TIMES = ['08:00', '12:00', '19:00'];

export const ReviewScheduleSheet = forwardRef<Ref, ReviewScheduleSheetProps>(
  ({ currentTime, onSave, onDismiss }, ref) => {
    const { styles, theme } = useStyles();
    const insets = useSafeAreaInsets();
    const { t } = useTranslation('profile');
    const [selectedTime, setSelectedTime] = useState(normalizeTime(currentTime));
    const selectedTimeRef = useRef(normalizeTime(currentTime));
    const [hour, minute] = splitTime(selectedTime);
    const hourListRef = useRef<ScrollView>(null);
    const minuteListRef = useRef<ScrollView>(null);
    const headingRef = useRef<React.ComponentRef<typeof Text>>(null);
    const hours = useMemo(() => Array.from({ length: 24 }, (_, value) => value), []);
    const minutes = useMemo(() => Array.from({ length: 60 }, (_, value) => value), []);

    const selectTime = useCallback((time: string) => {
      const normalized = normalizeTime(time);
      selectedTimeRef.current = normalized;
      setSelectedTime(normalized);
    }, []);

    useEffect(() => {
      selectTime(currentTime);
    }, [currentTime, selectTime]);

    const scrollToSelection = (
      list: React.RefObject<ScrollView | null>,
      index: number
    ) => {
      requestAnimationFrame(() =>
        list.current?.scrollTo({ y: index * ITEM_HEIGHT, animated: false })
      );
    };

    useEffect(() => {
      scrollToSelection(hourListRef, hour);
      scrollToSelection(minuteListRef, minute);
    }, [hour, minute]);

    const handleDismiss = () => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    };

    const updateHour = (value: number) => {
      const [, currentMinute] = splitTime(selectedTimeRef.current);
      selectTime(formatTime(value, currentMinute));
    };

    const updateMinute = (value: number) => {
      const [currentHour] = splitTime(selectedTimeRef.current);
      selectTime(formatTime(currentHour, value));
    };

    return (
      <CustomBottomSheetModal
        ref={ref}
        snapPoints={['75%']}
        enableDynamicSizing={false}
        enableContentPanningGesture={false}
        backdropAccessible={false}
        onChange={(index) => {
          if (index === 0 && headingRef.current) AccessibilityInfo.sendAccessibilityEvent(headingRef.current, 'focus');
        }}
        onDismiss={() => { selectTime(currentTime); onDismiss(); }}>
        <BottomSheetScrollView accessibilityViewIsModal contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + 16 }]} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.headerIcon} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Clock3 size={appIconSizes.xlargePlus} color={theme.violetDeep} />
            </View>
            <View style={styles.headerCopy}>
              <Text ref={headingRef} accessibilityRole="header" style={styles.title}>{t('dailyLearningTime')}</Text>
              <Text style={styles.subtitle}>{t('selectDailyLearningTime')}</Text>
            </View>
          </View>

          <LinearGradient colors={[theme.sunTint, theme.paper]} style={styles.preview}>
            <Text style={styles.previewLabel}>{t('currentTime')}</Text>
            <Text style={styles.previewTime}>{selectedTime}</Text>
            <Text style={styles.previewHint}>{t('dailyLearning')}</Text>
          </LinearGradient>

          <Text style={styles.instruction}>{t('scrollToChoose')}</Text>
          <View style={styles.wheel}>
            <View pointerEvents="none" style={styles.selectionHighlight} />
            <WheelColumn
              label={t('reminderHour')}
              data={hours}
              value={hour}
              listRef={hourListRef}
              onChange={updateHour}
            />
            <Text style={styles.colon} accessibilityElementsHidden importantForAccessibility="no">:</Text>
            <WheelColumn
              label={t('reminderMinute')}
              data={minutes}
              value={minute}
              listRef={minuteListRef}
              onChange={updateMinute}
            />
          </View>

          <View style={styles.quickRow}>
            <Text style={styles.quickLabel}>{t('quickTimes')}</Text>
            {QUICK_TIMES.map((time) => (
              <AnimatedPressable
                key={time}
                onPress={() => selectTime(time)}
                style={[styles.quickPill, selectedTime === time && styles.quickPillSelected]}>
                <Text style={[styles.quickText, selectedTime === time && styles.quickTextSelected]}>
                  {time}
                </Text>
              </AnimatedPressable>
            ))}
          </View>

          <View style={styles.footer}>
            <View style={styles.buttonSlot}>
              <AppButton fullWidth label={t('cancel')} onPress={handleDismiss} variant="secondary" />
            </View>
            <View style={styles.buttonSlot}>
              <AppButton fullWidth label={t('saveTime')} onPress={() => void onSave(selectedTimeRef.current)} />
            </View>
          </View>
        </BottomSheetScrollView>
      </CustomBottomSheetModal>
    );
  }
);

ReviewScheduleSheet.displayName = 'ReviewScheduleSheet';

function WheelColumn({
  label,
  data,
  value,
  listRef,
  onChange,
}: {
  label: string;
  data: number[];
  value: number;
  listRef: React.RefObject<ScrollView | null>;
  onChange: (value: number) => void;
}) {
  const { styles } = useStyles();
  const selectedIndex = data.indexOf(value);
  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    onChange(data[clampIndex(Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT), data.length)]);
  };
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel={label}
      accessibilityValue={{ min: data[0], max: data[data.length - 1], now: value, text: twoDigits(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        if (actionName === 'increment' || actionName === 'decrement') {
          const delta = actionName === 'increment' ? 1 : -1;
          onChange(data[clampIndex(selectedIndex + delta, data.length)]);
        }
      }}>
      <NativeViewGestureHandler disallowInterruption>
        <ScrollView
          ref={listRef}
          style={styles.wheelList}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onLayout={() => listRef.current?.scrollTo({ y: Math.max(0, selectedIndex) * ITEM_HEIGHT, animated: false })}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          nestedScrollEnabled
          scrollEnabled
          showsVerticalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          onScrollEndDrag={(event) => {
            if (!event.nativeEvent.velocity?.y) onScrollEnd(event);
          }}
          contentContainerStyle={{ paddingVertical: WHEEL_PADDING }}>
          {data.map((item) => (
            <View key={item} style={styles.wheelItem}>
              <Text style={[styles.wheelText, item === value && styles.wheelTextSelected]}>
                {twoDigits(item)}
              </Text>
            </View>
          ))}
        </ScrollView>
      </NativeViewGestureHandler>
    </View>
  );
}

function splitTime(value: string): [number, number] {
  const [hourValue, minuteValue] = value.split(':').map(Number);
  const hour = Number.isFinite(hourValue) ? Math.min(23, Math.max(0, hourValue)) : 9;
  const minute = Number.isFinite(minuteValue)
    ? Math.min(59, Math.max(0, minuteValue))
    : 0;
  return [hour, minute];
}

function normalizeTime(value: string) {
  const [hour, minute] = splitTime(value);
  return formatTime(hour, minute);
}

function formatTime(hour: number, minute: number) {
  return `${twoDigits(hour)}:${twoDigits(minute)}`;
}

function twoDigits(value: number) {
  return String(value).padStart(2, '0');
}

function clampIndex(value: number, length: number) {
  return Math.min(length - 1, Math.max(0, value));
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  sheet: { flexGrow: 1, paddingHorizontal: appSpacing.xl, paddingTop: appSpacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.mdTight, marginBottom: appSpacing.md },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: appRadii.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.violetTint,
  },
  headerCopy: { flex: 1 },
  title: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.screenTitle.fontSize },
  subtitle: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.micro },
  preview: {
    alignItems: 'center',
    borderColor: theme.sunLine,
    borderRadius: appRadii.card,
    borderWidth: 2,
    paddingVertical: appSpacing.compact,
    marginBottom: appSpacing.compact,
  },
  previewLabel: {
    color: theme.inkSoft,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  previewTime: {
    color: theme.ink,
    fontFamily: typography.displayExtraBold,
    fontSize: appTextStyles.display.fontSize,
    lineHeight: appTextStyles.display.lineHeight,
    marginTop: appSpacing.microTight,
  },
  previewHint: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize },
  instruction: {
    color: theme.inkSoft,
    fontFamily: typography.bodyBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    textAlign: 'center',
    marginBottom: appSpacing.tight,
  },
  wheel: {
    alignItems: 'center',
    backgroundColor: theme.paper,
    borderColor: theme.violetLine,
    borderRadius: appRadii.card,
    borderWidth: 2,
    flexDirection: 'row',
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  wheelList: { flexGrow: 0, height: ITEM_HEIGHT * VISIBLE_ITEMS, width: 82 },
  selectionHighlight: {
    backgroundColor: theme.violetTint,
    borderColor: theme.violetLine,
    borderRadius: appRadii.control,
    borderWidth: 2,
    height: ITEM_HEIGHT,
    left: '22%',
    position: 'absolute',
    right: '22%',
    top: WHEEL_PADDING,
  },
  wheelItem: { alignItems: 'center', height: ITEM_HEIGHT, justifyContent: 'center', width: 70 },
  wheelText: { color: theme.inkSoft, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.prompt.fontSize },
  wheelTextSelected: { color: theme.violetDeep, fontSize: appTextStyles.pageTitle.fontSize },
  colon: {
    color: theme.violetDeep,
    fontFamily: typography.displayExtraBold,
    fontSize: appTextStyles.pageTitle.fontSize,
    marginHorizontal: appSpacing.microPlus,
  },
  quickRow: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.smTight, marginTop: appSpacing.md, marginBottom: appSpacing.mdPlus },
  quickLabel: {
    color: theme.inkSoft,
    flex: 1,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    textTransform: 'uppercase',
  },
  quickPill: {
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: theme.violetTint,
    borderColor: theme.line,
    borderRadius: appRadii.compact,
    borderWidth: 2,
    paddingHorizontal: appSpacing.compact,
    paddingVertical: appSpacing.tight,
  },
  quickPillSelected: { backgroundColor: theme.violetTint, borderColor: theme.violetLine },
  quickText: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  quickTextSelected: { color: theme.violetDeep },
  footer: {
    alignItems: 'stretch',
    borderTopColor: theme.line,
    borderTopWidth: 2,
    flexDirection: 'row',
    gap: appSpacing.compact,
    marginTop: 'auto',
    paddingTop: appSpacing.mdPlus,
    paddingBottom: appSpacing.fine,
  },
  buttonSlot: { flex: 1 },
}));
