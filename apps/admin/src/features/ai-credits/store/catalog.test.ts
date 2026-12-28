import { describe, expect, it } from 'vitest';
import { validateCatalog, type Catalog } from './catalog';

describe('store catalog', () => {
  it('separates configured trial days from static claims', () => {
    const data = { plans: [{ key: 'year', price: '$42', trialDays: 7 }] } as Catalog;
    expect(validateCatalog(data, true, false)).toBeUndefined();
    for (const title of ['7-day free trial', '7 天免费试用']) {
      expect(validateCatalog({ ...data, hero: { title, subtitle: '' } }, true, false)).toMatch(/trial/);
    }
  });

  it('handles incomplete drafts and duplicate IDs', () => {
    expect(validateCatalog({ plans: [{ price: '$42' }] } as Catalog, true, true)).toContain('ID');
    expect(validateCatalog({ purchasePacks: [{ key: 'a' }, { key: 'a' }] } as Catalog, false, false)).toMatch(/unique/);
    expect(validateCatalog({ purchasesEnabled: true }, false, true)).toContain('上架');
  });

  it('validates optional website checkout amounts in MYR sen', () => {
    expect(validateCatalog({ purchasePacks: [{ key: 'small', webCheckoutPriceMyrSen: 390 }] } as Catalog, false, false)).toBeUndefined();
    expect(validateCatalog({ purchasePacks: [{ key: 'small', webCheckoutPriceMyrSen: 199 }] } as Catalog, false, true)).toContain('网页价格');
    expect(validateCatalog({ plans: [{ key: 'monthly', webInterval: 'month', price: 'RM 14.90', webCheckoutPriceMyrSen: 1490 }] } as Catalog, true, false)).toBeUndefined();
  });
});
