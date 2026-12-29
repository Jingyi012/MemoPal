import { App } from 'antd';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { WebCheckoutControl } from './WebCheckoutControl';

const { webShop, saveConfig, settings } = vi.hoisted(() => ({ settings: { enabled: false }, webShop: vi.fn(), saveConfig: vi.fn() }));
vi.mock('../../../api/adminSystemSettingsApi', () => ({ adminSystemSettingsApi: { webShop } }));
vi.mock('../../../hooks/useConfigEditor', () => ({
  useConfigEditor: ({ configKey }: { configKey: string }) => ({
    config: configKey === 'premium.subscription'
      ? { subscribeButton: { enabled: true }, plans: [{ isActive: true }] }
      : { ...settings, purchasesEnabled: false },
    saveConfig,
  }),
}));

afterEach(() => { cleanup(); settings.enabled = false; vi.clearAllMocks(); });

function mount() {
  const navigate = vi.fn();
  render(<QueryClientProvider client={new QueryClient()}>
    <App><WebCheckoutControl zh={false} navigate={navigate} /></App>
  </QueryClientProvider>);
  return navigate;
}

it('routes to the missing product settings without activating an empty shop', async () => {
  webShop.mockResolvedValue({ configured: true, offers: [] });
  const navigate = mount();
  await screen.findByText(/No web products/);
  expect(screen.getByRole('switch').hasAttribute('disabled')).toBe(true);
  expect(screen.getByText(/Allow purchases on mobile/)).toBeTruthy();
  expect(screen.getByText(/billing period/)).toBeTruthy();
  const [packs, plans] = screen.getAllByRole('button', { name: 'Configure' });
  fireEvent.click(packs);
  fireEvent.click(plans);
  expect(navigate.mock.calls).toEqual([['packs'], ['premium']]);
  expect(saveConfig).not.toHaveBeenCalled();
});

it('allows enabling checkout after the server reports a published web offer', async () => {
  webShop.mockResolvedValue({ configured: true, offers: [{ sku: 'starter', title: 'Starter', amount: 390, credits: 100 }] });
  mount();
  await screen.findByText(/Products ready/);
  fireEvent.click(screen.getByRole('switch'));
  expect(saveConfig).toHaveBeenCalledWith({ enabled: true, androidProvider: 'googlePlay' });
});

it('saves the Android channel without turning off web orders', async () => {
  settings.enabled = true;
  webShop.mockResolvedValue({ configured: true, offers: [{ sku: 'starter', title: 'Starter', amount: 390, credits: 100 }] });
  mount();
  await screen.findByText(/Accepting orders/);
  fireEvent.click(screen.getByRole('radio', { name: 'Stripe' }));
  expect(saveConfig).toHaveBeenCalledWith({ enabled: true, androidProvider: 'stripe' });
});
