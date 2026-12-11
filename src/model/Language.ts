const supportedLanguages = ['EN', 'DE', 'HR'] as const;

export type Language = (typeof supportedLanguages)[number];

export function parseLanguage(value: string | null | undefined): Language | undefined {
  const code = value?.trim().toUpperCase();
  return supportedLanguages.find((language) => language === code);
}
