import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing} from '@/theme/designSystem';
import { useState } from 'react';
import { View } from 'react-native';
import { Href, useRouter } from 'expo-router';
import { AppBottomSheet } from '@/components/AppBottomSheet';
import Ionicons from '@/core/icons/ionicons';
import AnimatedPressable from '@/components/AnimatedPressable';
import { LearningIconButton } from './LearningIconButton';
import { useLearningCopy, useLearningStyles } from './LearningUi';

export function LearningWorkspaceActions() {
  const router = useRouter(); const { zh } = useLearningCopy(); const { styles: s, theme } = useLearningStyles();
  const [open, setOpen] = useState(false);
  return <View style={[s.row, { gap: appSpacing.xs }]}>
    <LearningIconButton icon="add" label={zh ? '新建学习或记忆内容' : 'Create study or memory content'} onPress={() => setOpen(true)} />
    <AppBottomSheet visible={open} onClose={() => setOpen(false)}>
          <View style={s.row}><Text style={[s.title, { flex: 1 }]}>{zh ? '今天想学点什么？' : 'What will you learn today?'}</Text><LearningIconButton icon="close" variant="plain" label={zh ? '关闭' : 'Close'} onPress={() => setOpen(false)} /></View>
          {[{ route: '/education/word-list-import', icon: 'book-outline' as const, title: zh ? '创建词表' : 'Create a word list', body: zh ? '添加词语，开始听说和拼字游戏' : 'Add words for listening, speaking and spelling games' }].map(item =>
            <AnimatedPressable key={item.route} accessibilityRole="button" onPress={() => { setOpen(false); router.push(item.route as Href); }} style={[s.card, s.row]}>
              <View style={{ padding: appSpacing.md, borderRadius: appRadii.control, backgroundColor: theme.violetTint }}><Ionicons name={item.icon} size={27} color={theme.violetDeep} /></View><View style={{ flex: 1, gap: appSpacing.xs }}><Text style={s.heading}>{item.title}</Text><Text style={s.small}>{item.body}</Text></View><Ionicons name="chevron-forward" size={appIconSizes.xlarge} color={theme.violetDeep} />
            </AnimatedPressable>)}
    </AppBottomSheet>
  </View>;
}
