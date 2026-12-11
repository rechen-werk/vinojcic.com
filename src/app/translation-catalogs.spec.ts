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
  it('covers the API message contract and its interpolation parameters', () => {
    expect(catalogShape(en.api)).toEqual({
      SUCCESS: [],
      UNKNOWN_ERROR: [],
      INTERNAL_SERVER_ERROR: [],
      INVALID_INPUT: [],
      NOT_FOUND: [],
      CONFLICT: [],
      INVALID_UUID: [],
      INVALID_CREDENTIALS: [],
      CANT_DELETE_ADMIN_USER: [],
      USER_ALREADY_REGISTERED: [],
      SUCCESS_REGISTER: ['username'],
      SUCCESS_LOGIN: [],
      SUCCESS_UPDATE_SETTINGS: [],
      SUCCESS_UPDATE_PASSWORD: [],
      SUCCESS_UPDATE_IMAGE: [],
      SUCCESS_DELETE_IMAGE: [],
      SUCCESS_ROLE_CREATED: ['role'],
      SUCCESS_REGISTER_MAIL_SENT: ['name'],
      SUCCESS_USER_DELETE: ['username'],
      SUCCESS_ROLE_DELETE: ['role'],
      SUCCESS_RESET_EMAIL_SENT: ['email'],
      ERROR_USER_NOT_FOUND: [],
      ERROR_ROLE_NOT_FOUND: [],
      ERROR_IMAGE: [],
      ERROR_NO_FILE: [],
      ERROR_OLD_PASSWORD_INCORRECT: [],
      ERROR_ROLE_EXISTS: ['role'],
      ERROR_SYSTEM_USER_DELETE: [],
      ERROR_SYSTEM_ROLE_DELETE: [],
      ERROR_USER_NOT_ROLE_OWNER: [],
      ERROR_ADMIN_NEEDED: [],
      ERROR_EMAIL_REQUIRED: [],
      ERROR_EMAIL_NOT_EMAIL: ['email'],
    });
  });

  it.each([
    ['de', de],
    ['hr', hr],
  ] as const)('%s has the same keys and placeholders as en', (_language, catalog) => {
    expect(catalogShape(catalog)).toEqual(catalogShape(en));
  });
});
