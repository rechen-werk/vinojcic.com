import de from '../assets/i18n/de.json';
import en from '../assets/i18n/en.json';
import hr from '../assets/i18n/hr.json';

type Catalog = { [key: string]: string | Catalog };

function placeholders(text: string): string[] {
  return [...new Set(Array.from(text.matchAll(/{{\s*([\w.-]+)\s*}}/g), (match) => match[1]))].sort();
}

function catalogShape(catalog: Catalog, prefix = ''): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(catalog).flatMap(([key, value]) => {
      const path = `${prefix}${key}`;
      if (typeof value === 'string') {
        expect(value.trim(), path).not.toBe('');
        return [[path, placeholders(value)]];
      }
      return Object.entries(catalogShape(value, `${path}.`));
    }),
  );
}

describe('Translation catalogs', () => {
  it.each([
    ['de', de],
    ['hr', hr],
  ] as const)('%s has the same keys and placeholders as en', (_language, catalog) => {
    expect(catalogShape(catalog)).toEqual(catalogShape(en));
  });
});
