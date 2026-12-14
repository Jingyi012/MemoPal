import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AppImage } from '@/components/AppImage';
import { useOnline } from './QueryNotice';
import { createThemedStyles } from '@/theme/createThemedStyles';

type Props = ComponentProps<typeof AppImage> & { fallback?: ReactNode };

// Callers key this component by the asset so late events cannot affect a different preview.
export function PreviewImage({ fallback, onError, onLoad, ...props }: Props) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const online = useOnline();
  const { styles, theme } = useStyles();
  useEffect(() => {
    if (!online) return;
    setState(previous => previous === 'failed' ? 'loading' : previous);
  }, [online]);

  if (state === 'failed') return <>{fallback}</>;
  return <>
    {state === 'loading' && <View pointerEvents="none" style={styles.placeholder}>
      <ActivityIndicator size="small" color={theme.violetDeep} />
    </View>}
    <AppImage {...props} cachePolicy="memory-disk" placeholder={null} transition={150}
      onLoad={event => { setState('ready'); onLoad?.(event); }}
      onError={event => { setState('failed'); onError?.(event); }} />
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  placeholder: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.mintTint, alignItems: 'center', justifyContent: 'center' },
}));
