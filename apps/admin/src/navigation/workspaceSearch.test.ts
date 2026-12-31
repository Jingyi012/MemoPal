import { expect, it } from 'vitest';
import { workspaceLinks } from './workspaceSearch';
import { adminPaths } from './adminPaths';
it('indexes localized destinations while retaining guardian restrictions', () => {
  const items = workspaceLinks(true, false);
  expect(items.some((i) => i.value === adminPaths.educationFamilyAssignments)).toBe(false);
  expect(workspaceLinks(false, true).some((i) => i.value === adminPaths.educationFamilyAssignments)).toBe(true);
  expect(items.find((i) => i.search.includes('stripe'))?.value).toBe(adminPaths.aiCredits + '?tab=checkout');
  expect(items.find((i) => i.search.includes('manage courses'))?.title).toBe('管理课程');
  expect(new Set(items.map((i) => i.value)).size).toBe(items.length);
});
