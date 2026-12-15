import type { ReactNode } from 'react';
import { Button, Tag } from '../../design/index.tsx';
import { scopeLabel } from '../../globe/places.ts';
import type { Org, Place } from '../../globe/types.ts';
import OrgFacts from './OrgFacts.tsx';
import { contactLines, primaryContact, webLinks } from './orgContact.ts';

/** Everything known about one organization. */
export default function OrgDetail({ org, place }: { org: Org; place: Place }) {
  const { name, base, themes, activities, contactNote } = org;
  const primary = primaryContact(org);
  const contacts = contactLines(org);
  const links = webLinks(org);

  return (
    <>
      <div className="yn-org-head">
        <h2>{name.primary}</h2>
        {name.secondary && (
          <p className="yn-org-secondary" lang={name.secondaryLang ?? undefined}>
            {name.secondary}
          </p>
        )}
        <p className="yn-sub">{base ? `${place.en} · based in ${base.en}` : place.en}</p>
      </div>

      <OrgFacts org={org} scope={scopeLabel(org.scope)} />

      <div className="so-tags">
        {themes.map((theme) => (
          <Tag key={theme}>{theme}</Tag>
        ))}
      </div>

      {activities && (
        <Section title="Activities">
          <p className="yn-activities" lang="ko">
            {activities}
          </p>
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
        <Section title="Contact" className="yn-contacts">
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
        <Section title="Links" className="yn-links">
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
