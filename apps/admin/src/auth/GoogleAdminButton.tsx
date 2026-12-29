import { useAdminLanguage } from '../i18n/adminLanguage';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { retryDiscovery } from './loginFailure';
import { Button, Divider, Typography } from 'antd';
import { authApi } from '../api/authApi';

type GoogleIdentity = {
  initialize(options: { client_id: string; callback: (result: { credential: string }) => void }): void;
  renderButton(container: HTMLElement, options: { theme: string; size: string; locale: string }): void;
};

function identity() {
  return (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
}

type Props = { disabled: boolean; onCredential: (credential: string) => void };

export function GoogleAdminButton({ disabled, onCredential }: Props) {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const clientId = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID?.trim();
  const {
    data: enabled,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['auth', 'googleEnabled'],
    queryFn: authApi.googleEnabled,
    enabled: Boolean(clientId),
    retry: retryDiscovery,
    retryDelay: (attempt) => 800 * (attempt + 1),
    refetchOnWindowFocus: false,
  });
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const handler = useRef(onCredential);
  useEffect(() => {
    handler.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    const target = container.current;
    if (!enabled || !clientId || !target) return;
    let active = true;
    const render = () => {
      const id = identity();
      if (!id) return setFailed(true);
      id.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (active && credential) handler.current(credential);
        },
      });
      id.renderButton(target, { theme: 'outline', size: 'large', locale: zh ? 'zh-CN' : 'en' });
    };
    const script = document.createElement('script');
    if (identity()) render();
    else {
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = render;
      script.onerror = () => setFailed(true);
      document.head.append(script);
    }
    return () => {
      active = false;
      script.onload = script.onerror = null;
      script.remove();
      target.replaceChildren();
    };
  }, [clientId, enabled, zh]);

  if (clientId && isError && !enabled)
    return (
      <div role="alert">
        {zh ? '暂时无法确认 Google 登录是否可用。' : 'Could not check whether Google sign-in is available.'}
        <Button type="link" disabled={disabled || isFetching} onClick={() => void refetch()}>
          {zh ? '重新检查' : 'Check again'}
        </Button>
      </div>
    );
  if (!clientId || !enabled) return null;
  return (
    <>
      <Divider>{zh ? '仅限管理员' : 'Administrators only'}</Divider>
      {failed && (
        <Typography.Text type="secondary">
          {zh ? 'Google 登录暂不可用，请使用邮箱和密码。' : 'Google unavailable. Use email and password.'}
        </Typography.Text>
      )}
      <div ref={container} inert={disabled} style={{ display: 'flex', justifyContent: 'center' }} />
    </>
  );
}
