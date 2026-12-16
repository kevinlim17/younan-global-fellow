import type { Org } from '../../globe/types.ts';
import { useLang } from '../../i18n/context.ts';
import { EMPTY, namesIn, textIn } from '../../i18n/text.ts';

/** Scope, type, other names and representatives. */
export default function OrgFacts({ org }: { org: Org }) {
  const { lang, t } = useLang();
  const { aliases, representatives } = org;
  const note = textIn(lang, representatives.note) ?? t.org.representativeStatus[representatives.status];

  return (
    <dl className="yn-facts">
      <dt>{t.org.scope}</dt>
      <dd>{t.scopes[org.scope]}</dd>
      <dt>{t.org.type}</dt>
      <dd>{org.type[lang] ?? EMPTY}</dd>
      {aliases.length > 0 && (
        <>
          <dt>{t.org.aliases}</dt>
          <dd>{aliases.join(', ')}</dd>
        </>
      )}
      <dt>{t.org.representatives}</dt>
      <dd className="yn-people">
        {representatives.people.map(({ name, role, roleLocal }) => {
          const [mainName, otherName] = namesIn(lang, name);
          const [mainRole, otherRole] = namesIn(lang, { primary: role, secondary: roleLocal });
          return (
            <span key={name.primary}>
              <b>{otherName ? `${mainName} (${otherName})` : mainName}</b>
              <span className="yn-muted"> · {[mainRole, textIn(lang, otherRole)].filter(Boolean).join(' · ')}</span>
            </span>
          );
        })}
        {note && <span className="yn-muted">{note}</span>}
      </dd>
    </dl>
  );
}
