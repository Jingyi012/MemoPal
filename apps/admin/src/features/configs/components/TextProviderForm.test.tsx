import { App } from 'antd';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { TextProviderForm } from './TextProviderForm';

const properties = Object.fromEntries(
  ['model', 'endpoint', 'apiKey', 'batchSize', 'maxConcurrentRequests', 'timeoutSeconds', 'maxOutputTokens', 'reasoningEnabled']
    .map(key => [key, { title: key, type: key === 'reasoningEnabled' ? 'boolean'
      : ['model', 'endpoint', 'apiKey'].includes(key) ? 'string' : 'integer' }]),
);

it('isolates connection drafts, hides irrelevant fields and saves only the selected service', async () => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<App><TextProviderForm config={{ provider: 'gemini', model: 'example', apiKey: 'sample', endpoint: 'https://example.org/v1beta' }}
    properties={properties} loading={false} zh={false} error={null} onSave={onSave} /></App>);
  fireEvent.click(screen.getByText('OpenRouter'));
  expect(screen.queryByDisplayValue('sample')).not.toBeInTheDocument();
  expect(screen.getByText('maxOutputTokens')).toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox', { name: /model/ }), { target: { value: 'vendor/test' } });
  fireEvent.click(screen.getByText('Built-in templates'));
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('OpenRouter'));
  expect(screen.getByDisplayValue('vendor/test')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Ollama'));
  expect(screen.queryByText('maxOutputTokens')).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox', { name: /model/ }), { target: { value: 'local' } });
  fireEvent.change(screen.getByRole('textbox', { name: /endpoint/ }), { target: { value: 'http://localhost/api/chat' } });
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
    provider: 'ollama', apiKey: '', model: 'local', endpoint: 'http://localhost/api/chat',
  })));
});

it('requires a save to switch to templates and clears the previous connection', async () => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(<App><TextProviderForm config={{ provider: 'ollama', model: 'local', endpoint: 'http://localhost/api/chat', apiKey: 'sample' }}
    properties={properties} loading={false} zh error={null} onSave={onSave} /></App>);
  fireEvent.click(screen.getByText('内置模板'));
  expect(onSave).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
    provider: 'template', apiKey: '', model: '', endpoint: '',
  })));
});
