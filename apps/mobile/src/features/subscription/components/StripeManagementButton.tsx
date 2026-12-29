import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import { MemoButton, MemoStatus } from '@/components/ui/MemoPage';
import { useOnline } from '@/components/ui/QueryNotice';
import { useTranslation } from '@/core/i18n/useTranslation';
import { billingApi } from '../api/billing';

export function StripeManagementButton({ onReturn, compact = false }: {
  onReturn: () => Promise<void>;
  compact?: boolean;
}) {
  const { t } = useTranslation('subscription');
  const { t: wallet } = useTranslation('numberPeg');
  const online = useOnline();
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);
  const returning = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    const listener = AppState.addEventListener('change', state => {
      if (state !== 'active' || !returning.current) return;
      returning.current = false;
      void onReturn();
    });
    return () => { mounted.current = false; listener.remove(); };
  }, [onReturn]);

  async function open() {
    if (!online || opening) return;
    setOpening(true);
    setFailed(false);
    try {
      const url = await billingApi.createPortalSession();
      if (!mounted.current) return;
      returning.current = true;
      await Linking.openURL(url);
    } catch {
      returning.current = false;
      if (compact) Alert.alert(t('manageStripe'), t('portalFailed'));
      else setFailed(true);
    } finally {
      setOpening(false);
    }
  }

  if (compact) return <MemoButton secondary disabled={!online || opening}
    label={opening ? t('openingPortal') : wallet('planManage')} onPress={() => void open()} />;
  return <>
    <MemoButton label={opening ? t('openingPortal') : t('manageStripe')} disabled={!online || opening}
      onPress={() => void open()} />
    {failed && <MemoStatus message={t('portalFailed')} />}
  </>;
}
