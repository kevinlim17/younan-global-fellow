import { messages, type Lang } from '../../i18n/messages.ts';
import { textIn } from '../../i18n/text.ts';
import type { Org } from '../../globe/types.ts';

type Contact = Org['contacts'][number];
type ReachableContact = Contact & { href: string };

/** Only http(s) links from the data may become links on the page. */
const safeUrl = (url: string | null) => (url && /^https?:\/\//.test(url) ? url : null);

const opensPage = (contact: Contact) => contact.type === 'form' || contact.type === 'dm';

function contactHref({ type, value }: Contact) {
  if (type === 'email') return `mailto:${value}`;
  if (type === 'phone') return `tel:${value.replace(/[^+\d]/g, '')}`;
  return safeUrl(value);
}

function reachableContacts(org: Org): ReachableContact[] {
  return org.contacts.flatMap((contact: Contact) => {
    const href = contactHref(contact);
    return href ? [{ ...contact, href }] : [];
  });
}

/** The main button: an email if there is one, otherwise a contact form or direct message. */
export function primaryContact(org: Org, lang: Lang) {
  const t = messages[lang].org;
  const contacts = reachableContacts(org);
  const email = contacts.find((contact) => contact.type === 'email');
  if (email) return { label: t.sendEmail, href: email.href, target: undefined };

  const page = contacts.find(opensPage);
  if (!page) return null;
  return { label: textIn(lang, page.label) ?? (page.type === 'form' ? t.contactForm : t.directMessage), href: page.href, target: '_blank' };
}

/** Every way to reach the organization, as text for the contact list. */
export function contactLines(org: Org, lang: Lang) {
  const t = messages[lang].org;
  return reachableContacts(org).map((contact) => {
    const isPage = opensPage(contact);
    const label = textIn(lang, contact.label);
    const notes = [isPage ? null : label, textIn(lang, contact.note)].filter(Boolean);
    return {
      kind: t.contactKinds[contact.type] ?? contact.type,
      text: isPage ? label ?? t.openLink : contact.value,
      href: contact.href,
      target: isPage ? '_blank' : undefined,
      note: notes.map((note) => ` · ${note}`).join(''),
    };
  });
}

/** Website and social links. */
export function webLinks({ links }: Org, lang: Lang) {
  const others = links.others as { url: string; label: string | null }[];
  return [
    { label: messages[lang].org.website, url: links.website },
    { label: 'Instagram', url: links.instagram },
    { label: 'Facebook', url: links.facebook },
    { label: 'X', url: links.x },
    ...others.map(({ url, label }) => ({ label: textIn(lang, label) ?? url.replace(/^https?:\/\//, '').replace(/\/$/, ''), url })),
  ].flatMap(({ label, url }) => {
    const href = safeUrl(url);
    return href ? [{ label, href }] : [];
  });
}
