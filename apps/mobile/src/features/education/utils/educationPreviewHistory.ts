type BrowserNavigation = {
  currentEntry: { index: number } | null;
  entries: () => readonly Pick<NavigationHistoryEntry, 'sameDocument' | 'url'>[];
};

export function tryCoursePreviewBrowserBack(courseId: string, source: 'course' | 'path' | 'learn') {
  if (typeof window === 'undefined') return false;

  // A browser Forward can restore the preview without restoring its Expo Router stack.
  const navigation = (window as Window & { navigation?: BrowserNavigation }).navigation;
  const index = navigation?.currentEntry?.index ?? -1;
  if (!navigation || index < 1) return false;

  const previous = navigation.entries()[index - 1];
  if (!previous?.sameDocument || !previous.url) return false;

  const url = new URL(previous.url);
  const pathname = url.pathname.replace(/\/$/, '');
  const coursePath = `/community/education/${encodeURIComponent(courseId)}`;
  const pathCourseId = url.searchParams.get('courseId');
  const isSource = source === 'learn' ? pathname === ''
    : source === 'path' ? pathname === '/education/learning-path' && (!pathCourseId || pathCourseId === courseId)
      : pathname === coursePath && !url.searchParams.get('preview');
  if (!isSource) return false;

  window.history.back();
  return true;
}
