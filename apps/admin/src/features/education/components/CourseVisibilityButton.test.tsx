import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { AdminLanguageProvider } from '../../../i18n/adminLanguage';
import { CourseVisibilityButton } from './CourseVisibilityButton';

it('requires the exam declaration for publication and submits it with visibility', async () => {
  const change = vi.fn();
  render(<AdminLanguageProvider><CourseVisibilityButton isPublic={false} busy={false} onChange={change} /></AdminLanguageProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
  const dialog = within(await screen.findByRole('dialog'));
  const publish = dialog.getByRole('button', { name: 'Publish' });
  expect(publish).toBeDisabled();
  fireEvent.click(dialog.getByRole('checkbox'));
  fireEvent.click(publish);
  expect(change).toHaveBeenCalledWith({ isPublic: true, notConfidentialExamContent: true });
});
