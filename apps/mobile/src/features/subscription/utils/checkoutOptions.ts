export function isStripeCheckoutUrl(value?: string | null, live = false) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.origin === 'https://checkout.stripe.com' && !url.username && !url.password &&
      /^\/[a-z]\/pay\/cs_(test|live)_[A-Za-z0-9]+$/.test(url.pathname) &&
      url.pathname.includes(live ? '/cs_live_' : '/cs_test_');
  } catch {
    return false;
  }
}

// Native plans keep their original selection. Stripe lists only explicitly priced SKUs.
export function checkoutChoices<T extends { key: string }, U extends { sku: string }>(
  choices: T[], selected: string, offers: U[], stripeSelected: boolean,
) {
  const matches = stripeSelected ? choices.filter(item => offers.some(o => o.sku === item.key)) : [];
  const visible = stripeSelected ? matches : choices;
  const current = visible.some(item => item.key === selected) ? selected : visible[0]?.key;
  return { visible, current, offer: stripeSelected ? offers.find(item => item.sku === current) : undefined };
}

const returnRoutes = new Set([
  'profile', 'ai-credits',
  'education/create-course', 'education/word-list-import', 'palaces/create-room', 'palaces/create-custom',
]);

// A browser deep link may have opened the wallet above the shop. Only pop
// those screens when the original page is still mounted underneath.
export function checkoutReturnDepth(routes: readonly string[], status?: string | null) {
  if (status !== 'paid') return 0;
  const depth = routes.at(-1) === 'ai-credits' ? 2 : 1;
  const shop = routes.at(-depth);
  if (shop !== 'premium' && shop !== 'buy-ai-credits') return 0;
  return returnRoutes.has(routes.at(-depth - 1) ?? '') ? depth : 0;
}
