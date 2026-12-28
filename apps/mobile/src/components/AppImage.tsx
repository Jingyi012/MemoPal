import { Image, type ImageProps, type ImageSource } from 'expo-image';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { StyleSheet } from 'react-native';

// Standard "neutral" blurhash (frosted glass look)
const DEFAULT_BLURHASH = 'L6PZfSaD00%L00kq{w^O}v9f00ay';

interface AppImageProps extends ImageProps {
  imageUrl?: string;
  imageSource?: ImageProps['source'];
}

export const AppImage = ({
  imageUrl,
  imageSource,
  source,
  style,
  placeholder,
  onError,
  transition = 400, // Standard fade-in duration
  contentFit = 'cover', // Standard fit (replaces resizeMode)
  cachePolicy = 'disk', // Always cache to disk for offline support
  ...props
}: AppImageProps) => {
  const mapUri = (uri: string) => resolveMediaUrl(uri);

  const normalizeSource = (value: ImageProps['source']): ImageProps['source'] => {
    if (!value) return value;

    if (typeof value === 'string') {
      return mapUri(value);
    }

    if (Array.isArray(value)) {
      const mappedArray: ImageSource[] = value.map((item) => {
        if (typeof item === 'string') {
          return { uri: mapUri(item) };
        }

        if (item && typeof item === 'object' && 'uri' in item && typeof item.uri === 'string') {
          return { ...item, uri: mapUri(item.uri) };
        }

        return item as ImageSource;
      });

      return mappedArray;
    }

    if (typeof value === 'object' && 'uri' in value && value.uri) {
      return { ...value, uri: mapUri(value.uri) };
    }

    return value;
  };

  const resolvedSource: ImageProps['source'] = imageSource ?? (imageUrl
    ? { uri: mapUri(imageUrl) }
    : normalizeSource(source));

  const handleError: ImageProps['onError'] = (event) => {
    if (__DEV__) {
      // Image URLs can identify private room photos or contain signed tokens.
      console.warn('[MemoPal][Image] failed to load');
    }

    onError?.(event);
  };

  return (
    <Image
      {...props}
      // Prioritize imageUrl if provided, otherwise use standard source prop
      source={resolvedSource}
      onError={handleError}
      style={[styles.base, style]}
      contentFit={contentFit}
      transition={transition}
      cachePolicy={cachePolicy}
      // Passing null lets transparent artwork reveal its designed parent
      // surface instead of showing the default placeholder.
      placeholder={placeholder === undefined ? { blurhash: DEFAULT_BLURHASH } : placeholder}
    />
  );
};

const styles = StyleSheet.create({
  base: {
    width: '100%', // w-full
    height: '100%',
    overflow: 'hidden', // Ensures borderRadius works correctly
  },
});
