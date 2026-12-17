import type { Country } from './types.ts';

/** Where an organization can be shown: the places with a pin. A new one also needs a position in PLACE_POS (globe/places.ts). */
export const COUNTRIES: Country[] = [
  { code: 'KR', ko: '한국', en: 'South Korea' },
  { code: 'JP', ko: '일본', en: 'Japan' },
  { code: 'TW', ko: '대만', en: 'Taiwan' },
  { code: 'MN', ko: '몽골', en: 'Mongolia' },
  { code: 'TH', ko: '태국', en: 'Thailand' },
  { code: 'PH', ko: '필리핀', en: 'Philippines' },
  { code: 'ID', ko: '인도네시아', en: 'Indonesia' },
  { code: 'MY', ko: '말레이시아', en: 'Malaysia' },
  { code: 'SG', ko: '싱가포르', en: 'Singapore' },
  { code: 'MM', ko: '미얀마', en: 'Myanmar' },
  { code: 'IN', ko: '인도', en: 'India' },
  { code: 'BD', ko: '방글라데시', en: 'Bangladesh' },
  { code: 'PK', ko: '파키스탄', en: 'Pakistan' },
  { code: 'NP', ko: '네팔', en: 'Nepal' },
  { code: 'LK', ko: '스리랑카', en: 'Sri Lanka' },
  { code: 'BT', ko: '부탄', en: 'Bhutan' },
  { code: 'KG', ko: '키르기스스탄', en: 'Kyrgyzstan' },
  { code: 'HK', ko: '홍콩', en: 'Hong Kong' },
  { code: null, ko: '티베트', en: 'Tibet' },
  { code: null, ko: '동남아', en: 'Southeast Asia' },
];

/** Where a diaspora organization can work from: the countries in BASE_POS (globe/places.ts). */
export const BASES: Country[] = [
  { code: 'US', ko: '미국', en: 'United States' },
  { code: 'GB', ko: '영국', en: 'United Kingdom' },
  { code: 'CA', ko: '캐나다', en: 'Canada' },
  { code: 'AU', ko: '호주', en: 'Australia' },
  { code: 'DE', ko: '독일', en: 'Germany' },
  { code: 'FR', ko: '프랑스', en: 'France' },
  { code: 'NL', ko: '네덜란드', en: 'Netherlands' },
  ...COUNTRIES.filter(({ code }) => code && ['JP', 'KR', 'TW', 'TH'].includes(code)),
];

export const countryKey = ({ code, en }: Country) => code ?? en;
