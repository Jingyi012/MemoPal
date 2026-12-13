import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing } from '@/theme/designSystem';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useLearningStyles, useLearningTheme } from './LearningUi';
import { LearningPatternExplorer } from './LearningPatternExplorer';
import { useEducationCopy } from '../i18n';

import { parseStudyIllustration, type StudyIllustration } from '../utils/studyIllustrations';

export function LearningStudyIllustration({ code, label }: { code?: string | null; label?: string }) {
  const illustration = parseStudyIllustration(code);
  if (!illustration) return null;
  if (illustration.kind === 'pattern') return <LearningPatternExplorer key={code} code={code!} />;
  if (illustration.kind === 'fraction') return <FractionExplorer key={code} parts={illustration.parts} shaded={illustration.shaded} />;
  return <ShapeIllustration key={code} illustration={illustration} label={label} />;
}

function FractionExplorer({ parts, shaded }: { parts: number; shaded: number }) {
  const copy = useEducationCopy();
  const { styles: s, theme } = useLearningStyles();
  const subject = useLearningTheme();
  const initial = () => Array.from({ length: parts }, (_, index) => index < shaded);
  const [selected, setSelected] = useState(initial);
  const count = selected.filter(Boolean).length;
  return <View style={[s.card, { gap: appSpacing.comfortable, borderColor: subject.line, backgroundColor: theme.paper }]}>
    <Text accessibilityRole="header" style={s.heading}>{copy.learningIllustrationFractionTitle}</Text>
    <Text style={s.small}>{copy.learningIllustrationFractionDescription(parts)}</Text>
    <ScrollView horizontal nestedScrollEnabled contentContainerStyle={{ minWidth: '100%' }} style={{ width: '100%' }}>
    <View style={{ minWidth: parts * 44, flex: 1, flexDirection: 'row', borderRadius: appRadii.control, borderWidth: 2, borderColor: subject.color, overflow: 'hidden' }}>
      {selected.map((active, index) => <AnimatedPressable key={index} accessibilityRole="checkbox" accessibilityState={{ checked: active }}
        accessibilityLabel={copy.learningIllustrationFractionPart(index + 1)}
        onPress={() => setSelected(current => current.map((value, i) => i === index ? !value : value))}
        style={{ flex: 1, minHeight: 76, minWidth: 44, borderLeftWidth: index ? 2 : 0, borderLeftColor: subject.color, backgroundColor: active ? subject.color : theme.paper, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={[s.heading, { color: active ? theme.onAccent : theme.inkSoft }]}>{active ? '✓' : '·'}</Text>
      </AnimatedPressable>)}
    </View>
    </ScrollView>
    {parts > 4 ? <Text style={s.small}>{copy.learningIllustrationFractionSwipe}</Text> : null}
    <Text accessibilityLiveRegion="polite" style={s.body}>{copy.learningIllustrationFractionShaded(count, parts)}</Text>
    <AnimatedPressable accessibilityRole="button" onPress={() => setSelected(initial())} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={[s.small, { color: subject.color }]}>{copy.learningIllustrationFractionReset(shaded, parts)}</Text>
    </AnimatedPressable>
  </View>;
}

function ShapeIllustration({ illustration, label }: { illustration: Extract<StudyIllustration, { kind: 'shape' }>; label?: string }) {
  const { styles: s, theme } = useLearningStyles();
  const subject = useLearningTheme();
  const copy = useEducationCopy();
  const [visited, setVisited] = useState<number[]>([]);
  const corners: readonly (readonly [number, number])[] = illustration.shape === 'triangle' ? [[100, 26], [174, 164], [26, 164]]
    : illustration.shape === 'square' ? [[42, 42], [158, 42], [158, 158], [42, 158]] : Array.from({ length: illustration.sides }, (_, index) => { const angle = -Math.PI / 2 + index * 2 * Math.PI / illustration.sides; return [100 + 72 * Math.cos(angle), 100 + 72 * Math.sin(angle)] as const; });
  const complete = corners.length > 0 && visited.length === corners.length;
  return <View style={[s.card, { alignItems: 'center', gap: appSpacing.md, backgroundColor: theme.paper, borderColor: subject.line }]}>
    <Text accessibilityRole="header" style={s.heading}>{copy.learningIllustrationShapeTitle}</Text>
    <Text style={s.body}>{corners.length
      ? copy.learningIllustrationCornersPrompt
      : copy.learningIllustrationExplorePrompt}</Text>
    <View style={{ width: 200, height: 200 }}>
      <View accessible accessibilityRole="image" accessibilityLabel={label ?? copy.learningIllustrationImage}>
        <Svg width={200} height={200} viewBox="0 0 200 200">
          {illustration.shape === 'circle' ? <Circle cx={100} cy={100} r={72} fill={subject.tint} stroke={subject.color} strokeWidth={5} />
            : illustration.shape !== 'square' ? <Polygon points={corners.map(point => point.join(',')).join(' ')} fill={subject.tint} stroke={subject.color} strokeWidth={5} strokeLinejoin="round" />
              : <Rect x={42} y={42} width={116} height={116} fill={subject.tint} stroke={subject.color} strokeWidth={5} />}
        </Svg>
      </View>
      {corners.map(([x, y], index) => {
        const order = visited.indexOf(index);
        return <AnimatedPressable key={index} accessibilityRole="button"
          accessibilityState={{ selected: order >= 0 }}
          accessibilityLabel={copy.learningIllustrationCorner(index + 1, order >= 0)}
          onPress={() => setVisited(current => current.includes(index) ? current : [...current, index])}
          containerStyle={{ position: 'absolute', left: x - 22, top: y - 22, width: 44, height: 44 }}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ minWidth: 32, minHeight: 32, paddingHorizontal: appSpacing.xs, borderRadius: appRadii.control, borderWidth: 2, borderColor: subject.color,
            backgroundColor: order >= 0 ? subject.color : theme.paper, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[s.small, { color: order >= 0 ? theme.onAccent : subject.color }]}>{order >= 0 ? order + 1 : '·'}</Text>
          </View>
        </AnimatedPressable>;
      })}
    </View>
    {corners.length > 0 ? <Text accessibilityLiveRegion="polite" style={[s.body, { color: theme.ink }]}>{complete ? '✓ ' : ''}{copy.learningIllustrationCornersFound(visited.length)}</Text> : null}
    {corners.length > 0 ? <AnimatedPressable accessibilityRole="button" disabled={!visited.length} accessibilityState={{ disabled: !visited.length }} onPress={() => setVisited([])} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text style={[s.small, { color: visited.length ? subject.color : theme.inkSoft }]}>{copy.learningIllustrationCountAgain}</Text>
    </AnimatedPressable> : null}
  </View>;
}
