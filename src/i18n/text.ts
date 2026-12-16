import type { Lang } from './messages.ts';

const hasHangul = (text: string) => /[가-힣]/.test(text);

/** Stands in for a labelled value that has no text in this language yet. */
export const EMPTY = '—';

/** Notes and labels in the data exist in one language only: the English page leaves out the Korean ones. */
export const textIn = (lang: Lang, text: string | null) => (text && (lang === 'ko' || !hasHangul(text)) ? text : null);

/** The name to lead with and the one beside it: the Korean page puts a Korean name first. */
export function namesIn(lang: Lang, { primary, secondary }: { primary: string; secondary: string | null }): [string, string | null] {
  return lang === 'ko' && secondary && hasHangul(secondary) ? [secondary, primary] : [primary, secondary];
}
