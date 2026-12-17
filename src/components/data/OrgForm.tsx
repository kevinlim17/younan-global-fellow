import { useState, type ReactNode } from 'react';
import { BASES, COUNTRIES } from '../../data/countries.ts';
import { getAt, setAt } from '../../data/edit.ts';
import { CONTACT_TYPES, ORG_SCOPES, REP_STATUSES, type Org } from '../../data/types.ts';
import type { Problem } from '../../data/validate.ts';
import { Button, Tag } from '../../design/index.tsx';
import { useLang } from '../../i18n/context.ts';
import { namesIn } from '../../i18n/text.ts';
import { dataMessages } from '../../i18n/dataMessages.ts';
import { CountryField, FormContext, LinesField, SelectField, TextField, useForm } from './fields.tsx';

interface Props {
  org: Org;
  problems: Problem[];
  /** Tags beside the name: new, edited, needs fixing. */
  tags: ReactNode;
  onChange: (org: Org) => void;
  onDelete: () => void;
  onBack: () => void;
}

/** Every field of one organization. Edits apply at once; there is no save button. */
export default function OrgForm({ org, problems, tags, onChange, onDelete, onBack }: Props) {
  const { lang, t: site } = useLang();
  const t = dataMessages[lang];
  const [mainName, otherName] = namesIn(lang, org.name);
  const { people } = org.representatives;
  const links = [org.links.website, org.links.instagram, org.links.facebook, org.links.x, ...org.links.others.map(({ url }) => url)];
  const set = (path: string, value: unknown) => onChange(setAt(org, path, value));

  function changeScope(scope: string) {
    const next = setAt(org, 'scope', scope);
    onChange(scope === 'diaspora' ? next : { ...next, base: null });
  }

  return (
    <FormContext value={{ org, problems, set, t }}>
      <form className="yn-data-form" onSubmit={(event) => event.preventDefault()}>
        <button type="button" className="yn-data-link" onClick={onBack}>← {t.back}</button>
        <div className="yn-data-org">
          <div>
            <h2 id="yn-org-heading" tabIndex={-1}>{mainName || t.unnamed}</h2>
            <p className="yn-muted">{[otherName, `${t.fields.id} ${org.id}`, org.slug].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="so-tags">{tags}</div>
          <Button onClick={onDelete}>{t.remove}</Button>
        </div>

        <Section title={t.sections.basics} parts={['name', 'aliases', 'country', 'scope', 'base']} summary={[org.country[lang], site.scopes[org.scope]]} isOpen>
          <TextField path="name.primary" required />
          <TextField path="name.secondary" />
          <TextField path="name.secondaryLang" hint={t.hints.language} />
          <LinesField path="aliases" />
          <CountryField path="country" options={COUNTRIES} />
          <SelectField path="scope" options={ORG_SCOPES} labels={site.scopes} onChange={changeScope} />
          {org.scope === 'diaspora' && <CountryField path="base" options={BASES} />}
        </Section>

        <Section title={t.sections.about} parts={['type', 'themes', 'activities']} summary={[org.type[lang], ...org.themes[lang]]}>
          <TextField path="type.ko" />
          <TextField path="type.en" />
          <LinesField path="themes.ko" />
          <LinesField path="themes.en" />
          <TextField path="activities.ko" multiline />
          <TextField path="activities.en" multiline />
        </Section>

        <Section title={t.sections.representatives} parts={['representatives']} summary={people.length ? people.map(({ name }) => namesIn(lang, name)[0]) : [t.statuses[org.representatives.status]]} hint={t.hints.koreanNote}>
          <SelectField path="representatives.status" options={REP_STATUSES} labels={t.statuses} />
          <TextField path="representatives.note" />
          <Rows path="representatives.people" text={t.people} blank={{ name: { primary: '', secondary: null }, role: '', roleLocal: null }}>
            {(path) => (
              <>
                <TextField path={`${path}.name.primary`} required />
                <TextField path={`${path}.name.secondary`} />
                <TextField path={`${path}.role`} required />
                <TextField path={`${path}.roleLocal`} />
              </>
            )}
          </Rows>
        </Section>

        <Section title={t.sections.contacts} parts={['contacts', 'contactNote']} summary={org.contacts.map(({ value }) => value)} hint={t.hints.koreanNote}>
          <Rows path="contacts" text={t.contacts} blank={{ type: 'email', value: '', label: null, note: null }}>
            {(path) => (
              <>
                <SelectField path={`${path}.type`} options={CONTACT_TYPES} labels={site.org.contactKinds} />
                <TextField path={`${path}.value`} required />
                <TextField path={`${path}.label`} />
                <TextField path={`${path}.note`} />
              </>
            )}
          </Rows>
          <TextField path="contactNote" />
        </Section>

        <Section title={t.sections.links} parts={['links', 'linkNote']} summary={links.map((url) => url?.replace(/^https?:\/\/(www\.)?|\/$/g, ''))} hint={t.hints.koreanNote}>
          <TextField path="links.website" />
          <TextField path="links.instagram" />
          <TextField path="links.facebook" />
          <TextField path="links.x" />
          <Rows path="links.others" text={t.others} blank={{ url: '', label: null }}>
            {(path) => (
              <>
                <TextField path={`${path}.url`} required />
                <TextField path={`${path}.label`} />
              </>
            )}
          </Rows>
          <TextField path="linkNote" />
        </Section>

        <Section title={t.sections.internal} parts={['review']} summary={org.review} hint={t.hints.internal}>
          <LinesField path="review" />
        </Section>
      </form>
    </FormContext>
  );
}

/** A list whose entries have several fields, with buttons to add and remove one. */
function Rows({ path, text, blank, children }: { path: string; text: { one: string; add: string }; blank: object; children: (path: string) => ReactNode }) {
  const { org, set, t } = useForm();
  const rows = getAt(org, path) as object[];
  return (
    <div className="yn-data-rows">
      {rows.map((_, i) => (
        <fieldset key={i}>
          <legend>{text.one} {i + 1}</legend>
          <div className="yn-data-grid">{children(`${path}.${i}`)}</div>
          <button type="button" className="yn-data-link yn-data-remove" aria-label={`${t.removeRow}: ${text.one} ${i + 1}`} onClick={() => set(path, rows.filter((_row, j) => j !== i))}>{t.removeRow}</button>
        </fieldset>
      ))}
      <Button onClick={() => set(path, [...rows, blank])}>+ {text.add}</Button>
    </div>
  );
}

interface SectionProps {
  title: string;
  /** The parts of the organization edited here, to show when one of them has a problem. */
  parts: string[];
  /** What is in it, at a glance, while it is closed. */
  summary: (string | null | undefined)[];
  hint?: string;
  isOpen?: boolean;
  children: ReactNode;
}

/** One topic of the form; opens and closes. A topic that has problems starts open. */
function Section({ title, parts, summary, hint, isOpen = false, children }: SectionProps) {
  const { problems, t } = useForm();
  const hasProblem = problems.some(({ path }) => parts.includes(path.split('.')[0]));
  const [startsOpen] = useState(isOpen || hasProblem); // only the start: from then on the browser keeps track
  return (
    <details className="yn-data-section" open={startsOpen}>
      <summary>
        <h3>{title}</h3>
        <span className="yn-data-summary">{summary.filter(Boolean).join(' · ') || t.changes.none}</span>
        {hasProblem && <Tag className="is-problem">{t.status.problem}</Tag>}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
      </summary>
      <div className="yn-data-body">
        {hint && <p className="yn-muted">{hint}</p>}
        <div className="yn-data-grid">{children}</div>
      </div>
    </details>
  );
}
