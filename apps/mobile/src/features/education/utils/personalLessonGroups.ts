type Lesson = { id: string; title: string; parentUnitId?: string; parentUnitTitle?: string };

// Keep lesson indexes stable for resume, room bindings and server progress.
export function personalLessonGroups<T extends Lesson>(lessons: readonly T[]) {
  const groups = new Map<string, { id: string; title: string; lessons: { item: T; index: number }[] }>();
  lessons.forEach((item, index) => {
    const id = item.parentUnitId ?? item.id;
    if (!groups.has(id)) groups.set(id, { id, title: item.parentUnitTitle ?? item.title, lessons: [] });
    groups.get(id)!.lessons.push({ item, index });
  });
  return Array.from(groups.values());
}
