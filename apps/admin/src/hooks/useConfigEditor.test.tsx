import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useConfigEditor } from './useConfigEditor';

const api = vi.hoisted(() => ({ getByKey: vi.fn(), getDefault: vi.fn(), upsert: vi.fn() }));
vi.mock('../api/adminSystemSettingsApi', () => ({ adminSystemSettingsApi: api }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

function openEditor() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useConfigEditor({ configKey: 'premium.subscription' }), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  }).result;
}

it('keeps existing settings intact without merging starter plans', async () => {
  api.getByKey.mockResolvedValue({ value: '{"monthlyAiCredits":0,"plans":[]}' });
  const editor = openEditor();
  await waitFor(() => expect(editor.current.config).toEqual({ monthlyAiCredits: 0, plans: [] }));
  expect(api.getDefault).not.toHaveBeenCalled();
  expect(api.upsert).not.toHaveBeenCalled();
});

it('loads a missing setting from the API without saving it', async () => {
  api.getByKey.mockRejectedValue({ response: { status: 404 } });
  api.getDefault.mockResolvedValue({ monthlyAiCredits: 123 });
  const editor = openEditor();
  await waitFor(() => expect(editor.current.config).toEqual({ monthlyAiCredits: 123 }));
  expect(api.getDefault).toHaveBeenCalledWith('premium.subscription');
  expect(api.upsert).not.toHaveBeenCalled();
});

it.each(['offline', 'invalid'])('never substitutes defaults when data is %s', async reason => {
  if (reason === 'offline') api.getByKey.mockRejectedValue(new Error('offline'));
  else api.getByKey.mockResolvedValue({ value: 'null' });
  const editor = openEditor();
  await waitFor(() => expect(editor.current.loadError).toBeTruthy());
  expect(api.getDefault).not.toHaveBeenCalled();
  expect(api.upsert).not.toHaveBeenCalled();
});
