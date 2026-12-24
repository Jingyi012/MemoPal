import {
  ApartmentOutlined, AppstoreOutlined, BookOutlined, CrownOutlined, ExperimentOutlined,
  HomeOutlined, RocketOutlined, SkinOutlined, SlidersOutlined,
  StarOutlined, TrophyOutlined, UserOutlined, AudioOutlined,
} from '@ant-design/icons';
import { adminPaths as paths } from './adminPaths';

export const trialPath = paths.configPractice + '?tab=trial';

export function learningGroups(zh: boolean) {
  return [
    {
      id: 'practice',
      name: zh ? '练习与房间' : 'Practice & rooms',
      items: [
        { path: paths.configPractice, icon: SlidersOutlined, title: zh ? '练习规则' : 'Practice rules',
          detail: zh ? '公开课与自建课的题量、节奏和房间回想选项。' : 'Question counts, pace and room recall choices for public and personal courses.' },
        { path: trialPath, icon: ExperimentOutlined, title: zh ? '新手体验课' : 'Onboarding trial',
          detail: zh ? '新用户首次体验的词语和难度。' : 'Choose words and difficulty for first-time learners.' },
        { path: paths.configPractice + '?tab=speech', icon: AudioOutlined, title: zh ? '跟读识别' : 'Speaking',
          detail: zh ? '设置设备识别语言和跟读容错。' : 'Choose languages and matching tolerance for device recognition.' },
        { path: paths.palaceScenes, icon: HomeOutlined, title: zh ? '记忆房间' : 'Memory rooms',
          detail: zh ? '设置房间图片、地标和开放范围。' : 'Publish room templates with images and landmarks.' },
      ],
    },
    {
      id: 'rewards',
      name: zh ? '成长与奖励' : 'Progress & rewards',
      items: [
        { path: paths.configXp, icon: StarOutlined, title: zh ? '经验值奖励' : 'XP rewards',
          detail: zh ? '哪些操作可以获得多少经验。' : 'Set XP for learning actions.' },
        { path: paths.configLevels, icon: RocketOutlined, title: zh ? '等级' : 'Levels',
          detail: zh ? '升级所需的经验。' : 'Set XP thresholds for each level.' },
        { path: paths.configMilestones, icon: TrophyOutlined, title: zh ? '成就' : 'Achievements',
          detail: zh ? '徽章和解锁条件。' : 'Design badges and unlock conditions.' },
        { path: paths.configLeaderboards, icon: CrownOutlined, title: zh ? '排行榜' : 'Leaderboards',
          detail: zh ? '管理当前排行与草稿。' : 'Manage live rankings and drafts.' },
      ],
    },
    {
      id: 'personal',
      name: zh ? '权限与个性化' : 'Access & personalization',
      items: [
        { path: paths.configLimits, icon: ApartmentOutlined, title: zh ? '使用权限与额度' : 'Access & limits',
          detail: zh ? '不同方案可创建的课程与房间。' : 'Set course and room limits by plan.' },
        { path: paths.configAvatars, icon: UserOutlined, title: zh ? '学习伙伴' : 'Companions',
          detail: zh ? '伙伴形象、成长和对话。' : 'Artwork, growth and dialogue.' },
        { path: paths.configAppearance, icon: SkinOutlined, title: zh ? '外观' : 'Appearance',
          detail: zh ? '头像框和装饰。' : 'Profile frames and accessories.' },
      ],
    },
    {
      id: 'legacy',
      name: zh ? '旧版资料库' : 'Legacy library',
      items: [
        { path: paths.memoryCollections, icon: BookOutlined, title: zh ? '旧版合集' : 'Collections',
          detail: zh ? '管理独立于课程的旧版记忆资料。' : 'Older memory content managed separately from courses.' },
        { path: paths.predefinedMemoryLessonCategories, icon: AppstoreOutlined, title: zh ? '合集分类' : 'Categories',
          detail: zh ? '整理旧版合集。' : 'Organize legacy collections.' },
      ],
    },
  ];
}

export function learningSection(pathname: string) {
  const matches = (path: string) => pathname === path || pathname.startsWith(path + '/');
  if (matches(paths.educationCourses) || matches('/education/assessments')) return 'courses';
  if (matches(paths.predefinedMemoryLessons)) return 'legacy';
  return learningGroups(false).find(group => group.items.some(item => matches(item.path)))?.id;
}
