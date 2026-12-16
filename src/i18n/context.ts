import { createContext, useContext } from 'react';
import { messages, type Lang } from './messages.ts';

export const LangContext = createContext<Lang>('en');

export function useLang() {
  const lang = useContext(LangContext);
  return { lang, t: messages[lang] };
}
