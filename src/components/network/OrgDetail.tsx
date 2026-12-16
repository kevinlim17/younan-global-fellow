import type { ReactNode } from 'react';
import { Button, Tag } from '../../design/index.tsx';
import { useLang } from '../../i18n/context.ts';
import { EMPTY, namesIn, textIn } from '../../i18n/text.ts';
import type { Org, Place } from '../../globe/types.ts';
import OrgFacts from './OrgFacts.tsx';
import { contactLines, primaryContact, webLinks } from './orgContact.ts';

/** Everything known about one organization. */
export default function OrgDetail({ org, place }: { org: Org; place: Place }) {
  const { lang, t } = useLang();
  const { name, base } = org;
  const [mainName, otherName] = namesIn(lang, name);
  const themes: string[] = org.themes[lang];
  const activities = org.activities[lang];
  const contactNote = textIn(lang, org.contactNote);
  const primary = primaryContact(org, lang);
  const contacts = contactLines(org, lang);
  const links = webLinks(org, lang);

  return (
    <>
      <div className="yn-org-head">
        <h2>{mainName}</h2>
        {otherName && (
          <p className="yn-org-secondary" lang={otherName === name.primary ? 'en' : (name.secondaryLang ?? undefined)}>
            {otherName}
          </p>
        )}
        <p className="yn-sub">{base ? t.org.basedIn(place[lang], base[lang]) : place[lang]}</p>
      </div>

      <OrgFacts org={org} />

      <Section title={t.org.themes} className="yn-themes">
        {themes.length > 0 ? (
          <div className="so-tags">
            {themes.map((theme) => (
              <Tag key={theme}>{theme}</Tag>
            ))}
          </div>
        ) : (
          <p className="yn-activities">{EMPTY}</p>
        )}
      </Section>

      {/* Korean is the source: nothing there means nothing to tell, while English may still be waiting for its text. */}
      {(activities || lang === 'en') && (
        <Section title={t.org.activities}>
          <p className="yn-activities">{activities ?? EMPTY}</p>
        </Section>
      )}

      {primary && (
        <div className="yn-org-action">
          <Button variant="primary" href={primary.href} target={primary.target}>
            {primary.label}
          </Button>
        </div>
      )}

      {contacts.length > 0 && (
        <Section title={t.org.contact} className="yn-contacts">
          {contacts.map((contact) => (
            <span key={contact.kind + contact.href}>
              <span className="yn-muted">{contact.kind} </span>
              <a href={contact.href} target={contact.target} rel="noopener">
                {contact.text}
              </a>
              <span className="yn-muted">{contact.note}</span>
            </span>
          ))}
        </Section>
      )}
      {contactNote && <p className="yn-sub">※ {contactNote}</p>}

      {links.length > 0 && (
        <Section title={t.org.links} className="yn-links">
          <div className="so-tags">
            {links.map((link) => (
              <a key={link.href} className="so-tag" href={link.href} target="_blank" rel="noopener">
                {link.label} ↗
              </a>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

function Section({ title, className = '', children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <div className={`yn-section ${className}`.trim()}>
      <p className="yn-label">{title}</p>
      {children}
    </div>
  );
}
