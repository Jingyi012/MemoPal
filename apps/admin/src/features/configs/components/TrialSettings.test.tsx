import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { defaultTrialRules } from '../../../../../../shared/learning/trialRules';
import { TrialEditor } from './TrialSettings';

afterEach(cleanup);

it('preserves edits across levels and rejects duplicate translations before publishing', () => {
  const save = vi.fn().mockResolvedValue(undefined);
  render(<TrialEditor initial={defaultTrialRules} onSave={save} saving={false} error={null} />);
  const submit = () => screen.getByRole('button', { name: 'Save trial' });
  expect(submit()).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Chinese 2'), { target: { value: '猫' } });
  fireEvent.click(screen.getByRole('radio', { name: 'Challenge' }));
  expect(screen.getByLabelText('English 1')).toHaveValue('compass');
  fireEvent.click(screen.getByRole('switch', { name: 'Speak' }));
  expect(submit()).toBeDisabled();
  fireEvent.click(screen.getByRole('radio', { name: 'Beginner' }));
  expect(screen.getByLabelText('Chinese 2')).toHaveValue('猫');
  fireEvent.click(screen.getByText('Reset this level'));
  expect(screen.getByLabelText('Chinese 2')).toHaveValue('鱼');
  expect(submit()).toBeEnabled();
  fireEvent.click(submit());
  expect(save).toHaveBeenCalledWith({
    ...defaultTrialRules,
    confident: { ...defaultTrialRules.confident, speak: false },
  });
});
