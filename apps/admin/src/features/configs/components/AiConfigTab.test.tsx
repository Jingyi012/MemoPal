import { App } from 'antd';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CreditSettings } from './AiConfigTab';

const saveConfig = vi.hoisted(() => vi.fn());
vi.mock('../../../hooks/useConfigEditor', () => ({
  useConfigEditor: () => ({
    config: {
      purchasePacks: [{ sku: 'mini', credits: 100 }],
      imageCost: 5,
      textCost: 2,
      courseWordCost: 0,
    },
    saveConfig,
  }),
}));

it('validates only AI prices and keeps the shared catalog when the image rate changes', async () => {
  render(
    <App>
      <CreditSettings zh={false} />
    </App>,
  );
  const coursePrice = screen.getByRole('spinbutton', { name: /Credits per generated item/ });
  expect(coursePrice).toHaveDisplayValue('0');
  fireEvent.change(coursePrice, { target: { value: '' } });
  fireEvent.blur(coursePrice);
  const input = screen.getByRole('spinbutton', { name: /Credits per image/ });
  fireEvent.change(input, { target: { value: '6' } });
  fireEvent.blur(input);
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await waitFor(() =>
    expect(saveConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        purchasePacks: [{ sku: 'mini', credits: 100 }],
        imageCost: 6,
        textCost: 2,
      }),
    ),
  );
  expect(saveConfig.mock.calls[0][0]).not.toHaveProperty('courseWordCost');
});
