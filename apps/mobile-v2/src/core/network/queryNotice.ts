export type LoadSource = {
  data: unknown;
  isError: boolean;
  isPending: boolean;
  isFetchedAfterMount?: boolean;
  isPaused: boolean;
  isFetching: boolean;
  isFetchNextPageError?: boolean;
  fetchNextPage?: () => Promise<unknown>;
  refetch: () => Promise<unknown>;
};

// A cached result remains useful even while a background refresh is failing.
export function queryNotice(sources: readonly LoadSource[], online: boolean, requireFresh = false) {
  if (!sources.length) return 'none';
  if (!online) return requireFresh || sources.every(item => item.data === undefined) ? 'unavailable' : 'none';
  const failed = sources.filter(item => item.isError);
  if (failed.length) return failed.some(item => item.isFetching) ? 'loading' : 'error';
  if (requireFresh && sources.some(item => item.isFetchedAfterMount === false)) return 'loading';
  if (sources.some(item => item.isPending && !item.isPaused)) return 'loading';
  return 'none';
}

// Only keep an open editor mounted for transport failures or a temporary server outage.
export function canRetainDraft(verified: boolean, errors: readonly unknown[]) {
  return verified && errors.every(error => {
    if (error == null) return true;
    const { response, isAxiosError } = error as { response?: { status?: number }; isAxiosError?: boolean };
    return response ? (response.status ?? 0) >= 500 : isAxiosError === true;
  });
}
