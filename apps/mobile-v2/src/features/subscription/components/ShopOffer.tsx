import { StyleSheet, View } from 'react-native';
import { Check } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoHero } from '@/components/ui/MemoHero';
import { Momo } from '@/components/ui/Momo';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoStatus } from '@/components/ui/MemoPage';
import { AiCreditToken } from '@/features/ai-credits/components/AiCreditToken';
import type { useStoreCheckout } from '@/features/ai-credits/hooks/useStoreCheckout';
import AnimatedPressable from '@/components/AnimatedPressable';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';

export function ShopHero({ eyebrow, title, body, premium = false }: {
  eyebrow: string; title: string; body: string; premium?: boolean;
}) {
  const { styles, theme } = useStyles();
  return <MemoHero colors={premium ? [theme.sunTint, theme.heroHalo] : [theme.heroHalo, theme.skyTint]} style={styles.hero}>
    <View style={styles.copy}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
    {premium ? <Momo size={84} mood="excited" /> : <AiCreditToken size={56} />}
  </MemoHero>;
}

type Choice = { key: string; title: string; price: string; period?: string; badge?: string | null; note?: string };
type Store = ReturnType<typeof useStoreCheckout>;

export function ShopOffer({ choices, selected, select, store, action, unavailable, enabled, heading, hint }: {
  choices: Choice[]; selected: string; select: (key: string) => void; store: Store;
  action: string; unavailable: string; enabled: boolean; heading: string; hint?: string;
}) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('subscription');
  const price = store.price(selected);
  const choice = choices.find(item => item.key === selected);
  const ready = enabled && !!price && !store.connecting;
  const status = store.status ?? (store.connecting ? t('connecting') : ready ? null : unavailable);

  return <View style={styles.options}>
    <View style={styles.heading}>
      <Text style={styles.label}>{heading}</Text>
      {!!hint && <Text style={styles.note}>{hint}</Text>}
    </View>
    <View accessibilityRole="radiogroup" style={styles.options}>
      {choices.map(item => {
        const checked = item.key === selected;
        return <AnimatedPressable key={item.key} accessibilityRole="radio"
          accessibilityState={{ checked, disabled: store.busy }} disabled={store.busy}
          onPress={() => select(item.key)} style={[styles.option, checked && styles.checked]}>
          <View style={[styles.radio, checked && styles.mark]}>
            {checked && <Check size={appIconSizes.small} color={theme.onAccent} strokeWidth={3} />}
          </View>
          <View style={styles.copy}>
            <Text style={styles.label}>{item.title}</Text>
            {!!item.badge && <Text style={styles.badge}>{item.badge}</Text>}
            {!!item.note && <Text style={styles.note}>{item.note}</Text>}
          </View>
          <View style={styles.price}>
            <Text style={styles.label}>{store.price(item.key) ?? item.price}</Text>
            {!!item.period && <Text style={[styles.note, { textAlign: 'right', alignSelf: 'stretch' }]}>{item.period}</Text>}
          </View>
        </AnimatedPressable>;
      })}
    </View>
    {status && <MemoStatus message={status} loading={store.connecting} />}
    {ready && <MemoButton disabled={store.busy} label={[action, price + (choice?.period ?? '')].join(' · ')}
      onPress={() => void store.buy(selected)} />}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, padding: appSpacing.lg },
  copy: { flex: 1, gap: appSpacing.xs },
  eyebrow: { ...appTextStyles.welcomeEyebrow, color: theme.violetDeep },
  title: { ...appTextStyles.figmaHeading, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.ink },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: appSpacing.xs },
  options: { gap: appSpacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, padding: appSpacing.md,
    borderRadius: appRadii.card, borderWidth: 2, borderColor: theme.line, backgroundColor: theme.paper, minHeight: 68 },
  checked: { borderColor: theme.violetDeep, backgroundColor: theme.mintTint },
  radio: { height: 20, width: 20, borderRadius: appRadii.pill, borderWidth: 2, borderColor: theme.line,
    alignItems: 'center', justifyContent: 'center' },
  mark: { backgroundColor: theme.violetDeep, borderColor: theme.violetDeep },
  price: { minWidth: 68, maxWidth: '45%', alignItems: 'flex-end' },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  note: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  badge: { ...appTextStyles.figmaCaption, color: theme.ink, alignSelf: 'flex-start', backgroundColor: theme.sunTint,
    borderRadius: appRadii.small, paddingHorizontal: appSpacing.sm, paddingVertical: appSpacing.microPlus },
}));
