// Portal URLs are single-use credentials. Do not persist or log them.
export function isStripePortalUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const target = new URL(value);
    return target.origin === 'https://billing.stripe.com' && !target.username && !target.password &&
      /^\/p\/(?:session\/)?[^/]+$/.test(target.pathname) && target.pathname !== '/p/login';
  } catch {
    return false;
  }
}
