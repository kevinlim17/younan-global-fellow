import type { Org } from '../../globe/types.ts';

type Contact = Org['contacts'][number];
type ReachableContact = Contact & { href: string };

const KIND_LABELS: Record<string, string> = { email: 'Email', phone: 'Phone', form: 'Form', dm: 'DM' };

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
export function primaryContact(org: Org) {
  const contacts = reachableContacts(org);
  const email = contacts.find((contact) => contact.type === 'email');
  if (email) return { label: 'Send an email', href: email.href, target: undefined };

  const page = contacts.find(opensPage);
  if (!page) return null;
  return { label: page.label || (page.type === 'form' ? 'Contact form' : 'Direct message'), href: page.href, target: '_blank' };
}

/** Every way to reach the organization, as text for the contact list. */
export function contactLines(org: Org) {
  return reachableContacts(org).map((contact) => {
    const isPage = opensPage(contact);
    const notes = [isPage ? null : contact.label, contact.note].filter(Boolean);
    return {
      kind: KIND_LABELS[contact.type] ?? contact.type,
      text: isPage ? contact.label || 'Open' : contact.value,
      href: contact.href,
      target: isPage ? '_blank' : undefined,
      note: notes.map((note) => ` · ${note}`).join(''),
    };
  });
}

/** Website and social links. */
export function webLinks({ links }: Org) {
  const others = links.others as { url: string; label: string | null }[];
  return [
    { label: 'Website', url: links.website },
    { label: 'Instagram', url: links.instagram },
    { label: 'Facebook', url: links.facebook },
    { label: 'X', url: links.x },
    ...others.map(({ url, label }) => ({ label: label || url.replace(/^https?:\/\//, '').replace(/\/$/, ''), url })),
  ].flatMap(({ label, url }) => {
    const href = safeUrl(url);
    return href ? [{ label, href }] : [];
  });
}
