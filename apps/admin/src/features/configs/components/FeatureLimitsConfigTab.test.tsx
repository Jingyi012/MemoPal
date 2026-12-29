import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import FeatureLimitsTab from './FeatureLimitsConfigTab';

const editor = vi.hoisted(() => ({
  config: { customLessonsPerPalace: { free: 6, premium: 12 }, customCoverPremiumOnly: true },
  loadError: null as string | null,
  saveConfig: vi.fn().mockResolvedValue(undefined),
  refreshConfig: vi.fn(),
}));
vi.mock('../../../hooks/useConfigEditor', () => ({ useConfigEditor: () => editor }));

afterEach(() => {
  cleanup();
  editor.loadError = null;
  vi.clearAllMocks();
});

it('saves explicit access flags and retains unrelated legacy limits', async () => {
  render(<FeatureLimitsTab />);
  fireEvent.click(screen.getAllByText('Premium only')[0]);
  fireEvent.click(screen.getByText('Save access and limits'));
  await waitFor(() =>
    expect(editor.saveConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        ...editor.config,
        multiLessonPremiumOnly: true,
        customPalaces: { free: 5, premium: 2147483647 },
        wordPhotosPremiumOnly: false,
      }),
    ),
  );
});

it('keeps defaults out of the form when the server cannot be reached', () => {
  editor.loadError = 'Unable to load rules';
  render(<FeatureLimitsTab />);
  expect(screen.queryByText('Save access and limits')).toBeNull();
  fireEvent.click(screen.getByText('Retry'));
  expect(editor.refreshConfig).toHaveBeenCalledOnce();
});

it('lets administrators choose a finite Premium room limit without changing landmarks', async () => {
  render(<FeatureLimitsTab />);
  fireEvent.click(screen.getByText('Unlimited rooms'));
  fireEvent.change(screen.getByLabelText('Premium room limit'), { target: { value: '35' } });
  fireEvent.click(screen.getByText('Save access and limits'));
  await waitFor(() => expect(editor.saveConfig).toHaveBeenCalledWith(expect.objectContaining({
    customPalaces: { free: 5, premium: 35 },
    customLocationsPerPalace: { free: 15, premium: 100 },
  })));
});
