export const ORG_SCOPES = ['national', 'regional', 'diaspora'] as const;
export const REP_STATUSES = ['confirmed', 'partial', 'unknown', 'none'] as const;
export const CONTACT_TYPES = ['email', 'phone', 'form', 'dm'] as const;

/** ISO code, or null for places without one (Tibet, Southeast Asia). */
export interface Country {
  code: string | null;
  ko: string;
  en: string;
}

/** One entry of data/organizations.json. Written out, not inferred from the file, so that editing the data can't change the types. */
export interface Org {
  id: number;
  slug: string;
  scope: (typeof ORG_SCOPES)[number];
  country: Country;
  /** Home base; diaspora organizations only. */
  base: Country | null;
  name: { primary: string; secondary: string | null; secondaryLang: string | null };
  aliases: string[];
  representatives: {
    status: (typeof REP_STATUSES)[number];
    people: { name: { primary: string; secondary: string | null }; role: string; roleLocal: string | null }[];
    note: string | null;
  };
  links: {
    website: string | null;
    instagram: string | null;
    facebook: string | null;
    x: string | null;
    others: { url: string; label: string | null }[];
  };
  linkNote: string | null;
  contacts: { type: (typeof CONTACT_TYPES)[number]; value: string; label: string | null; note: string | null }[];
  contactNote: string | null;
  type: { ko: string | null; en: string | null };
  themes: { ko: string[]; en: string[] };
  activities: { ko: string | null; en: string | null };
  /** Internal to-dos, not shown on the globe page. */
  review: string[];
}
