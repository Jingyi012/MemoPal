import { Form } from 'antd';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { StoreFields } from './StoreFields';

afterEach(cleanup);

it('displays ringgit, stores integer sen and clears a web price without changing the mobile price', () => {
  const data = { purchasePacks: [{ key: 'mini', label: 'Mini', credits: 50, price: 5,
    webCheckoutPriceMyrSen: 390, sortOrder: 1, isActive: true }] };
  const changed = vi.fn();
  render(<Form initialValues={data} onValuesChange={(_, values) => changed(values.purchasePacks[0])}>
    <StoreFields type="purchasePacks" data={data} zh={false} />
  </Form>);
  const price = screen.getByLabelText('Stripe web price');
  expect((price as HTMLInputElement).value).toBe('3.90');
  fireEvent.change(price, { target: { value: '14.90' } });
  expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ webCheckoutPriceMyrSen: 1490, price: 5 }));
  fireEvent.change(price, { target: { value: '' } });
  expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ webCheckoutPriceMyrSen: null, price: 5 }));
});
