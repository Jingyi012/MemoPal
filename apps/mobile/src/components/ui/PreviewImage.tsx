import { Image } from 'expo-image';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { AppImage } from '@/components/AppImage';
import { useOnline } from './QueryNotice';
import { createThemedStyles } from '@/theme/createThemedStyles';

type Props = ComponentProps<typeof AppImage> & { fallback?: ReactNode };

// Callers key this component by the asset so late events cannot affect a different preview.
export function PreviewImage({ fallback, onError, onLoad, ...props }: Props) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [cachedUri, setCachedUri] = useState<string>();
  const online = useOnline();
  const { styles, theme } = useStyles();
  useEffect(() => {
    if (!online) return;
    setState(previous => previous === 'failed' ? 'loading' : previous);
  }, [online]);

  const failed: NonNullable<Props['onError']> = async event => {
    // Android may request a different image size when the offline banner changes the layout.
    if (Platform.OS === 'android' && !cachedUri && !props.imageSource && props.imageUrl) {
      const path = await Image.getCachePathAsync(resolveMediaUrl(props.imageUrl)).catch(() => null);
      if (path) {
        setCachedUri(path.startsWith('file:') ? path : 'file://' + path);
        return;
      }
    }
    setCachedUri(undefined);
    setState('failed');
    onError?.(event);
  };

  if (state === 'failed') return <>{fallback}</>;
  return <>
    {state === 'loading' && <View pointerEvents="none" style={styles.placeholder}>
      <ActivityIndicator size="small" color={theme.violetDeep} />
    </View>}
    <AppImage {...props} imageSource={cachedUri ? { uri: cachedUri } : props.imageSource} cachePolicy="memory-disk" placeholder={null} transition={150}
      onLoad={event => { setState('ready'); onLoad?.(event); }}
      onError={failed} />
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  placeholder: { ...StyleSheet.absoluteFillObject, zIndex: 1, backgroundColor: theme.mintTint, alignItems: 'center', justifyContent: 'center' },
}));
