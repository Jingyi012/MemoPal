export type LoadSource = {
  data: unknown;
  isError: boolean;
  isPending: boolean;
  isPaused: boolean;
  isFetching: boolean;
  refetch: () => Promise<unknown>;
};

// A cached result remains useful even while a background refresh is failing.
export function queryNotice(sources: readonly LoadSource[], online: boolean) {
  if (!online) return sources.every(item => item.data === undefined) ? 'unavailable' : 'none';
  const failed = sources.filter(item => item.isError);
  if (failed.length) return failed.some(item => item.isFetching) ? 'loading' : 'error';
  if (sources.some(item => item.isPending && !item.isPaused)) return 'loading';
  return 'none';
}
