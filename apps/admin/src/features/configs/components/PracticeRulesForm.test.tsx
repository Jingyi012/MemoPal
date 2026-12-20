import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { defaultPracticeRules } from '../../../../../../shared/learning/practiceRules';
import { PracticeRulesForm } from './PracticeRulesForm';

afterEach(cleanup);

it('previews the current cadence, discards edits and submits only validated changes', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  render(<PracticeRulesForm initial={defaultPracticeRules} onSave={save} saving={false} error={null} />);
  const submit = screen.getByRole('button', { name: 'Save practice' });
  expect(submit).toBeDisabled();
  expect(screen.getByText('4 · Tiles')).toBeInTheDocument();
  const interval = screen.getByLabelText('Dictations between tile puzzles');
  fireEvent.change(interval, { target: { value: '2' } });
  expect(await screen.findByText('4 · Write')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Discard edits'));
  expect(await screen.findByText('4 · Tiles')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('switch', { name: 'Picture match' }));
  fireEvent.click(submit);
  await waitFor(() => expect(save).toHaveBeenCalledWith({ ...defaultPracticeRules, includePicture: false }));
});

it('previews and saves the same room option limit without changing listening', async () => {
  const save = vi.fn().mockResolvedValue(undefined);
  render(<PracticeRulesForm initial={defaultPracticeRules} onSave={save} saving={false} error={null} />);
  const choices = screen.getByLabelText('Picture, meaning & room choices');
  fireEvent.change(choices, { target: { value: '4' } });
  expect(await screen.findByText('Memory room · up to 4 choices')).toBeInTheDocument();
  fireEvent.click(screen.getByText('2 words'));
  expect(await screen.findByText('Memory room · up to 2 choices')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Save practice' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith({ ...defaultPracticeRules, matchingChoices: 4 }));
});
