import { ArrowLeftOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';
import { useAdminLanguage } from '../i18n/adminLanguage';
import { adminPaths } from '../navigation/adminPaths';
import { learningGroups } from '../navigation/learningSetup';
import './learningSetup.css';

export function LearningNav({ section }: { section: string }) {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const { pathname } = useLocation();
  // The course and lesson pages provide their own parent link.
  if (pathname.startsWith(adminPaths.educationCourses + '/')) return null;
  const group = learningGroups(zh).find(item => item.id === section);
  const label = zh ? '学习设置' : 'Learning setup';
  return <nav className="learning-nav" aria-label={label}>
    <Link to={adminPaths.education}><ArrowLeftOutlined /> {label}</Link>
    {group && section !== 'practice' && group.items.map(item =>
      <Link key={item.path} to={item.path}
        aria-current={(pathname.startsWith(item.path) ||
          (item.path === adminPaths.memoryCollections && pathname.startsWith(adminPaths.predefinedMemoryLessons))) ? 'page' : undefined}>{item.title}</Link>)}
  </nav>;
}
