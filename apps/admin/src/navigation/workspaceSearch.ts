import { portalMenu } from './adminMenu';
import { adminPaths } from './adminPaths';
import { learningGroups } from './learningSetup';
import { billingGroups, systemSections } from './settingsSections';

function destinations(zh: boolean, guardian: boolean) {
  const entries = new Map<string, { title: string; group: string; keywords?: string }>();
  for (const item of portalMenu(true, guardian, zh)) {
    if (item.routes) {
      for (const route of item.routes) entries.set(route.path, { title: route.name, group: item.name });
    } else entries.set(item.path, { title: item.name, group: 'MemoPal' });
  }
  entries.set(adminPaths.educationCourses, {
    title: zh ? '管理课程' : 'Manage courses',
    group: zh ? '学习设置' : 'Learning setup',
    keywords: 'Excel import 导入 词表 单元 课节',
  });
  for (const group of learningGroups(zh))
    for (const item of group.items)
      entries.set(item.path, { title: item.title, group: group.name, keywords: item.detail });
  for (const group of billingGroups(zh))
    for (const item of group.items)
      entries.set(adminPaths.aiCredits + '?tab=' + item.key, {
        title: item.label,
        group: group.name,
        keywords: item.key === 'checkout' ? 'Stripe Google Play Apple 付款 支付' : '',
      });
  for (const [key, title] of Object.entries(systemSections(zh)))
    entries.set(adminPaths.systemSettings + '?section=' + key, {
      title,
      group: zh ? '系统设置' : 'System settings',
    });
  return entries;
}

export function workspaceLinks(zh: boolean, guardian: boolean) {
  const other = destinations(!zh, guardian);
  return [...destinations(zh, guardian)].map(([value, entry]) => {
    const alt = other.get(value);
    return {
      value,
      ...entry,
      search: [entry.title, entry.group, entry.keywords, alt?.title, alt?.group, alt?.keywords]
        .join(' ')
        .toLowerCase(),
    };
  });
}
