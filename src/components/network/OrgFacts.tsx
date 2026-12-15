import type { Org } from '../../globe/types.ts';

/** Shown when the data has no note about the representatives. */
const STATUS_NOTES: Record<string, string> = {
  unknown: 'Not confirmed',
  none: 'No public representative',
};

/** Scope, type, other names and representatives. */
export default function OrgFacts({ org, scope }: { org: Org; scope: string }) {
  const { type, aliases, representatives } = org;
  const note = representatives.note || STATUS_NOTES[representatives.status];

  return (
    <dl className="yn-facts">
      <dt>Scope</dt>
      <dd>{scope}</dd>
      <dt>Type</dt>
      <dd>{type || '—'}</dd>
      {aliases.length > 0 && (
        <>
          <dt>Also known as</dt>
          <dd>{aliases.join(', ')}</dd>
        </>
      )}
      <dt>Representatives</dt>
      <dd className="yn-people">
        {representatives.people.map(({ name, role, roleLocal }) => (
          <span key={name.primary}>
            <b>{name.secondary ? `${name.primary} (${name.secondary})` : name.primary}</b>
            <span className="yn-muted"> · {[role, roleLocal].filter(Boolean).join(' · ')}</span>
          </span>
        ))}
        {note && <span className="yn-muted">{note}</span>}
      </dd>
    </dl>
  );
}
