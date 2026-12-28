import { expect, it, vi } from 'vitest';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import { defaultSpeechRules } from '../../../../../../shared/learning/speechRules';
import { SpeechForm } from './SpeechSettings';

it('saves device matching tolerance and preserves the language list', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  render(<SpeechForm zh initial={defaultSpeechRules} saving={false} onSave={save} />);
  fireEvent.click(screen.getByRole('switch'));
  fireEvent.click(screen.getByRole('button', { name: '保存跟读设置' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith({ ...defaultSpeechRules, acceptCloseAlternative: false }));
});
