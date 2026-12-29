import { MemoLoading } from '@/components/ui/MemoLoading';
import { AppText as Text } from '@/components/ui/AppText';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import type { LoadSource } from '@/core/network/queryNotice';
import { useScrollPaging } from '@/components/ui/useScrollPaging';
import { MemoButton } from '@/components/ui/MemoPage';
import { ChevronDown, ChevronLeft, ChevronRight, Check } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { MemorySet } from '@/features/memory-sets/types/memorySet.types';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  placeNames: Map<string, string>; sets: MemorySet[]; current?: MemorySet; onSelect: (id: string) => void;
  pages?: LoadSource & { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => Promise<unknown> };
};

export function RoomWordSwitcher({ placeNames, sets, current, onSelect, pages }: Props) {
  const { t } = useTranslation('palace');
  const { styles, theme } = useStyles();
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const index = sets.findIndex(item => item.id === current?.id);
  const online = useOnline();
  const more = !!pages?.hasNextPage;
  const paging = useScrollPaging(open && online && pages?.hasNextPage && !pages.isFetching && !pages.isError
    ? { cursor: sets.length, next: () => void pages.fetchNextPage() } : undefined);
  const multiple = sets.length > 1 || more;
  const select = (id: string) => { setOpen(false); onSelect(id); };
  const step = (offset: number) => {
    const next = index + offset;
    if (more && (next < 0 || next >= sets.length)) { setOpen(true); return; }
    select(sets[(next + sets.length) % sets.length].id);
  };
  if (!sets.length && !more) return null;
  const count = t('wordSetIndex', { index: index + 1, count: sets.length });
  return <>
    <View style={styles.bar}>
      {sets.length > 1 && index >= 0 && <Pressable accessibilityRole="button" accessibilityLabel={t('previousWordSet')}
        onPress={() => step(-1)} style={styles.arrow}><ChevronLeft color={theme.violetDeep} size={appIconSizes.xlarge} /></Pressable>}
      <Pressable accessibilityRole={multiple ? 'button' : 'text'} accessibilityState={{ expanded: open }}
        disabled={!multiple} onPress={() => setOpen(true)} style={styles.middle}>
        <View style={styles.copy} accessibilityLiveRegion="polite">
          {multiple && index >= 0 ? <Text style={styles.count}>{count}{more ? '+' : ''}</Text> : null}
          <Text numberOfLines={1} style={styles.title}>{current?.title || t('roomDetailMemoriesHeading')}</Text>
        </View>
        {multiple && <ChevronDown color={theme.violetDeep} size={appIconSizes.medium} />}
      </Pressable>
      {sets.length > 1 && index >= 0 && <Pressable accessibilityRole="button" accessibilityLabel={t('nextWordSet')}
        onPress={() => step(1)} style={styles.arrow}><ChevronRight color={theme.violetDeep} size={appIconSizes.xlarge} /></Pressable>}
    </View>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={t('closeWordSets')} onPress={() => setOpen(false)} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: insets.bottom + appSpacing.md }]}>
          <Text accessibilityRole="header" style={styles.heading}>{t('roomDetailMemoriesHeading')}</Text>
          <ScrollView {...paging}>
            {sets.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === current?.id }}
              style={[styles.option, item.id === current?.id && styles.selected]} onPress={() => select(item.id)}>
              <View style={styles.copy}>
                <Text style={styles.title}>{item.title}</Text>
                <Text numberOfLines={2} style={styles.preview}>{item.items.slice(0, 4).map(word => {
                  const binding = item.techniquePlan?.palaceBindings?.find(link => link.memoryItemId === word.id);
                  return (binding && placeNames.get(binding.locusId)) || word.answer;
                }).join(' · ')}</Text>
              </View>
              {item.id === current?.id && <Check size={appIconSizes.large} color={theme.violetDeep} />}
            </Pressable>)}
            {pages?.isFetchingNextPage && <MemoLoading compact message={t('roomDetailLoadingMore')} />}
            {pages && more && <QueryNotice sources={[pages]} requireFresh={!online} />}
          </ScrollView>
          <MemoButton secondary label={t('closeWordSets')} onPress={() => setOpen(false)} />
        </View>
      </View>
    </Modal>
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', borderRadius: appRadii.r19, backgroundColor: theme.paper, padding: appSpacing.xs },
  arrow: { width: 44, height: 44, borderRadius: appRadii.r15, backgroundColor: theme.mintTint, alignItems: 'center', justifyContent: 'center' },
  middle: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: appSpacing.md, minHeight: 44 },
  copy: { flex: 1, gap: appSpacing.micro },
  count: { ...appTextStyles.eyebrow, color: theme.violetDeep },
  title: { ...appTextStyles.figmaLabel, color: theme.ink },
  heading: { ...appTextStyles.figmaHeading, color: theme.ink },
  preview: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,34,44,0.42)' },
  sheet: { maxHeight: '80%', padding: appSpacing.lg, gap: appSpacing.md, backgroundColor: theme.paper, borderTopLeftRadius: appRadii.r23, borderTopRightRadius: appRadii.r23 },
  option: { flexDirection: 'row', alignItems: 'center', padding: appSpacing.md, borderRadius: appRadii.r15 },
  selected: { backgroundColor: theme.mintTint },
}));
