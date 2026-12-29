import { AdminLanguageProvider } from '../i18n/adminLanguage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { apiClient, tokenStorageKey } from '../lib/apiClient';
import { AuthProvider } from './AuthContext';
import LoginPage from '../pages/LoginPage';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  localStorage.clear();
});

function mount(enabled = true) {
  vi.stubEnv('VITE_GOOGLE_WEB_CLIENT_ID', 'web-client');
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: { google: enabled } } });
  const initialize = vi.fn();
  const renderButton = vi.fn((target: HTMLElement) => { target.textContent = 'Google'; });
  vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } });
  const client = new QueryClient();
  render(<QueryClientProvider client={client}><MemoryRouter><AdminLanguageProvider><AuthProvider>
    <LoginPage />
  </AuthProvider></AdminLanguageProvider></MemoryRouter></QueryClientProvider>);
  return { initialize, client };
}

it.each(['Admin', 'User'])('checks the JWT role before storing a Google session for %s', async role => {
  const { initialize } = mount();
  const token = 'header.' + btoa(JSON.stringify({ role })) + '.signature';
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
    data: { data: { user: { accountMode: 'Standard' }, token, refreshToken: 'refresh' } },
  });
  await screen.findByText('Google');
  await act(async () => initialize.mock.calls[0][0].callback({ credential: 'google-id-token' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/auth/google/admin',
    expect.objectContaining({ googleIdToken: 'google-id-token', deviceId: expect.any(String) })));
  if (role === 'Admin') await waitFor(() => expect(localStorage.getItem(tokenStorageKey)).toBe(token));
  else {
    await screen.findByText(/Google sign-in failed/);
    expect(localStorage.getItem(tokenStorageKey)).toBeNull();
  }
});

it('keeps password sign-in available when Google is disabled', async () => {
  const { initialize, client } = mount(false);
  await waitFor(() => expect(client.getQueryData(['auth', 'googleEnabled'])).toBe(false));
  expect(initialize).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});

it('submits the existing password flow without Google configuration', async () => {
  vi.stubEnv('VITE_GOOGLE_WEB_CLIENT_ID', '');
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
    data: { data: { user: { role: 'Admin' }, token: 'password-session' } },
  });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><AdminLanguageProvider><AuthProvider>
    <LoginPage />
  </AuthProvider></AdminLanguageProvider></MemoryRouter></QueryClientProvider>);
  fireEvent.change(screen.getByPlaceholderText('admin@memopal.local'), { target: { value: 'admin@example.com' } });
  fireEvent.change(screen.getByPlaceholderText('Enter password'), { target: { value: 'test-only' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/auth/login',
    expect.objectContaining({ email: 'admin@example.com', password: 'test-only' })));
  await waitFor(() => expect(localStorage.getItem(tokenStorageKey)).toBe('password-session'));
});

it('switches sign-in and validation to Chinese using the global preference', async () => {
  mount(false);
  fireEvent.click(screen.getByText('简体中文'));
  fireEvent.click(screen.getByRole('button', { name: /登\s*录/ }));
  await screen.findByText('请输入邮箱。');
  expect(localStorage.getItem('memopal.admin.language')).toBe('zh-Hans');
});
