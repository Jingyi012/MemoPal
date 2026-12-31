import { expect, it } from 'vitest';
import { localizedSettingsSchema } from './localizedSettingsSchema';

it('translates nested labels without changing stored strings, schema keys or validation', () => {
  const schema = {
    title: 'Policy Sections',
    items: { properties: { title: { title: 'Heading', default: 'Heading', maxLength: 80 } } },
  };
  expect(localizedSettingsSchema(schema)).toEqual({
    title: '政策章节',
    items: { properties: { title: { title: '小标题', default: 'Heading', maxLength: 80 } } },
  });
  expect(schema.items.properties.title.title).toBe('Heading');
});
