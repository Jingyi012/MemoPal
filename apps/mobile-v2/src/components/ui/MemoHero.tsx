import { appRadii, appShadows } from '@/theme/designSystem';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

type Props = {
  colors: readonly [string, string, ...string[]];
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function MemoHero({ colors, children, style }: Props) {
  return <View style={styles.surface}>
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[style, styles.content]}>
      <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" viewBox="0 0 360 170" preserveAspectRatio="xMaxYMid slice">
          <Circle cx="320" cy="64" r="104" fill="#FFFFFF" opacity={0.19} />
          <Circle cx="320" cy="64" r="94" stroke="#FFFFFF" strokeOpacity={0.44} strokeWidth="1.5" fill="none" />
          <Path d="M0 153 Q81 187 217 146 T360 127 V170 H0Z" fill="#18B6A4" opacity={0.09} />
          <Path d="M202 24 Q213 24 213 12 Q213 24 224 24 Q213 24 213 36 Q213 24 202 24" fill="#FFFFFF" opacity={0.88} />
          <Circle cx="233" cy="13" r="3" fill="#FFFFFF" opacity={0.82} />
        </Svg>
      </View>
      {children}
    </LinearGradient>
  </View>;
}

const styles = StyleSheet.create({
  surface: { borderRadius: appRadii.r25, ...appShadows.panel },
  content: { borderRadius: appRadii.r25, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(38,60,69,0.07)' },
});
