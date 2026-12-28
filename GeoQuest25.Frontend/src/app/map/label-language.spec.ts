import { inLanguage } from './label-language';

describe('inLanguage', () => {
  it('replaces the language of the style in nested expressions', () => {
    const textField = ['coalesce', ['get', 'name_en'], ['get', 'name']] as const;
    expect(inLanguage([...textField], 'de')).toEqual(['coalesce', ['get', 'name_de'], ['get', 'name']]);
    expect(inLanguage([...textField], 'en')).toEqual(textField);
  });

  it('keeps labels without a language', () => {
    expect(inLanguage(['get', 'ref'], 'de')).toEqual(['get', 'ref']);
  });
});
