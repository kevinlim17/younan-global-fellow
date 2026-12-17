import type { ReactNode } from 'react';
import { BASES, COUNTRIES } from '../../data/countries.ts';
import { getAt, setAt } from '../../data/edit.ts';
import { CONTACT_TYPES, ORG_SCOPES, REP_STATUSES, type Org } from '../../data/types.ts';
import type { Problem } from '../../data/validate.ts';
import { Button } from '../../design/index.tsx';
import { useLang } from '../../i18n/context.ts';
import { dataMessages } from '../../i18n/dataMessages.ts';
import { CountryField, FormContext, LinesField, SelectField, TextField, useForm } from './fields.tsx';

interface Props {
  org: Org;
  problems: Problem[];
  onChange: (org: Org) => void;
  onDelete: () => void;
  onBack: () => void;
}

/** Every field of one organization. Edits apply at once; there is no save button. */
export default function OrgForm({ org, problems, onChange, onDelete, onBack }: Props) {
  const { lang, t: site } = useLang();
  const t = dataMessages[lang];
  const set = (path: string, value: unknown) => onChange(setAt(org, path, value));

  function changeScope(scope: string) {
    const next = setAt(org, 'scope', scope);
    onChange(scope === 'diaspora' ? next : { ...next, base: null });
  }

  return (
    <FormContext value={{ org, problems, set, t }}>
      <form className="yn-data-form" onSubmit={(event) => event.preventDefault()}>
        <div className="yn-data-bar">
          <Button onClick={onBack}>← {t.back}</Button>
          <Button onClick={onDelete}>{t.remove}</Button>
        </div>
        <h2 id="yn-org-heading" tabIndex={-1}>{org.name.primary || t.unnamed}</h2>
        <p className="yn-muted">{t.fields.id} {org.id} · {t.fields.slug} {org.slug}</p>

        <Section title={t.sections.basics}>
          <TextField path="name.primary" required />
          <TextField path="name.secondary" />
          <TextField path="name.secondaryLang" hint={t.hints.language} />
          <LinesField path="aliases" />
          <CountryField path="country" options={COUNTRIES} />
          <SelectField path="scope" options={ORG_SCOPES} labels={site.scopes} onChange={changeScope} />
          {org.scope === 'diaspora' && <CountryField path="base" options={BASES} />}
        </Section>

        <Section title={t.sections.about}>
          <TextField path="type.ko" />
          <TextField path="type.en" />
          <LinesField path="themes.ko" />
          <LinesField path="themes.en" />
          <TextField path="activities.ko" multiline />
          <TextField path="activities.en" multiline />
        </Section>

        <Section title={t.sections.representatives} hint={t.hints.koreanNote}>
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

        <Section title={t.sections.contacts} hint={t.hints.koreanNote}>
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

        <Section title={t.sections.links} hint={t.hints.koreanNote}>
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

        <Section title={t.sections.internal} hint={t.hints.internal}>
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
          <button type="button" className="yn-data-link" onClick={() => set(path, rows.filter((_row, j) => j !== i))}>{t.removeRow}</button>
        </fieldset>
      ))}
      <Button onClick={() => set(path, [...rows, blank])}>+ {text.add}</Button>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      <h3>{title}</h3>
      {hint && <p className="yn-muted">{hint}</p>}
      <div className="yn-data-grid">{children}</div>
    </section>
  );
}
