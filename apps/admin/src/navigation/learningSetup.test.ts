import { describe, expect, it } from 'vitest';
import { portalMenu } from './adminMenu';
import { adminPaths } from './adminPaths';
import { learningGroups, learningSection, trialPath } from './learningSetup';

describe('learning setup', () => {
  it('keeps one admin destination and one link per configuration task in both languages', () => {
    for (const zh of [true, false]) {
      const menu = portalMenu(true, false, zh);
      expect(menu.filter(item => item.path === adminPaths.education)).toHaveLength(1);
      const links = learningGroups(zh).flatMap(group => group.items.map(item => item.path));
      expect(new Set(links).size).toBe(links.length);
      for (const path of Object.values(adminPaths)) {
        if (typeof path === 'string' && path.startsWith(adminPaths.configsRoot + '/')) {
          expect(links).toContain(path);
        }
      }
      expect(links).toContain(trialPath);
      expect(menu.flatMap(item => [item.path, ...item.routes?.map(route => route.path) ?? []])
        .filter(path => links.includes(path))).toEqual([]);
    }
  });

  it('keeps deep links in the correct section', () => {
    expect(learningSection(adminPaths.educationCourse('a'))).toBe('courses');
    expect(learningSection(adminPaths.palaceSceneEditor('b'))).toBe('practice');
    expect(learningSection(adminPaths.memoryCollectionLessons('c'))).toBe('legacy');
    expect(learningSection(adminPaths.educationClassroom('d'))).toBeUndefined();
    expect(learningSection(adminPaths.educationCourseReports)).toBeUndefined();
  });

  it('keeps teaching roles separate from admin and gates family practice', () => {
    const routes = (admin: boolean, guardian: boolean) => portalMenu(admin, guardian, false)
      .flatMap(item => item.routes ?? []).map(route => route.path);
    expect(routes(false, false)).toContain(adminPaths.educationCourses);
    expect(portalMenu(false, true, false)).toHaveLength(1);
    for (const admin of [true, false]) {
      expect(routes(admin, false)).not.toContain(adminPaths.educationFamilyAssignments);
      expect(routes(admin, true)).toContain(adminPaths.educationFamilyAssignments);
    }
  });
});
