// Form fields that read and write one value of the organization, found by its path (e.g. "contacts.0.value").
import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { countryKey } from '../../data/countries.ts';
import { getAt } from '../../data/edit.ts';
import type { Country, Org } from '../../data/types.ts';
import type { Problem } from '../../data/validate.ts';
import { useLang } from '../../i18n/context.ts';
import { fieldLabel, type DataMessages } from '../../i18n/dataMessages.ts';

interface Form {
  org: Org;
  problems: Problem[];
  set: (path: string, value: unknown) => void;
  t: DataMessages;
}

export const FormContext = createContext<Form | null>(null);
export const useForm = () => useContext(FormContext)!;

interface FieldProps {
  path: string;
  hint?: string;
}

/** Label, hint and problems around a control; `children` gets the attributes that tie them together. */
function Field({ path, hint, children }: FieldProps & { children: (props: { id: string; 'data-path': string; 'aria-invalid': boolean; 'aria-describedby': string }) => ReactNode }) {
  const { problems, t } = useForm();
  const id = useId();
  const own = problems.filter((problem) => problem.path === path);
  return (
    <div className="yn-data-field">
      <label htmlFor={id}>{fieldLabel(t, path)}</label>
      {children({ id, 'data-path': path, 'aria-invalid': own.length > 0, 'aria-describedby': `${id}-about` })}
      <p id={`${id}-about`}>
        {own.map(({ kind }) => <span key={kind} className="yn-data-error">{t.problems[kind]}</span>)}
        {hint && <span className="yn-muted">{hint}</span>}
      </p>
    </div>
  );
}

/** Text; empty becomes null, or stays '' where the data always has text (`required`). */
export function TextField({ path, hint, required, multiline }: FieldProps & { required?: boolean; multiline?: boolean }) {
  const { org, set } = useForm();
  const value = (getAt(org, path) as string | null) ?? '';
  const save = (text: string) => set(path, text || (required ? '' : null));
  const Control = multiline ? 'textarea' : 'input';
  return (
    <Field path={path} hint={hint}>
      {(props) => (
        <Control
          {...props}
          required={required}
          rows={multiline ? 4 : undefined}
          value={value}
          onChange={(event) => save(event.target.value)}
          onBlur={() => value !== value.trim() && save(value.trim())}
        />
      )}
    </Field>
  );
}

/** A list of texts, one per line. Keeps what was typed, so that a line can be empty while editing. */
export function LinesField({ path }: FieldProps) {
  const { org, set, t } = useForm();
  const [text, setText] = useState(() => (getAt(org, path) as string[]).join('\n'));
  const lines = (typed: string) => typed.split('\n').map((line) => line.trim()).filter(Boolean);
  return (
    <Field path={path} hint={t.hints.onePerLine}>
      {(props) => (
        <textarea
          {...props}
          rows={Math.max(3, text.split('\n').length)}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            set(path, lines(event.target.value));
          }}
          onBlur={() => setText(lines(text).join('\n'))}
        />
      )}
    </Field>
  );
}

interface SelectProps extends FieldProps {
  options: readonly string[];
  labels: Record<string, string>;
  onChange?: (value: string) => void;
}

export function SelectField({ path, options, labels, onChange }: SelectProps) {
  const { org, set } = useForm();
  return (
    <Field path={path}>
      {(props) => (
        <select {...props} value={getAt(org, path) as string} onChange={(event) => (onChange ?? ((value) => set(path, value)))(event.target.value)}>
          {options.map((option) => <option key={option} value={option}>{labels[option]}</option>)}
        </select>
      )}
    </Field>
  );
}

/** Picks a country as a whole: its code and both names. */
export function CountryField({ path, options }: FieldProps & { options: Country[] }) {
  const { lang } = useLang();
  const { org, set, t } = useForm();
  const value = getAt(org, path) as Country | null;
  return (
    <Field path={path}>
      {(props) => (
        <select {...props} value={value ? countryKey(value) : ''} onChange={(event) => set(path, options.find((country) => countryKey(country) === event.target.value))}>
          {!value && <option value="" disabled>{t.hints.choose}</option>}
          {options.map((country) => <option key={countryKey(country)} value={countryKey(country)}>{country[lang]}</option>)}
        </select>
      )}
    </Field>
  );
}
