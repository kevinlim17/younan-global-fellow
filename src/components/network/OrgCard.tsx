import { Tag } from '../../design/index.tsx';
import type { Org } from '../../globe/types.ts';

/** An organization in the list; opens its details. */
export default function OrgCard({ org, onOpen }: { org: Org; onOpen: () => void }) {
  const { name, type, themes } = org;
  return (
    <button type="button" className="yn-org" onClick={onOpen}>
      <span className="yn-org-name">{name.primary}</span>
      {name.secondary && (
        <span className="yn-org-local" lang={name.secondaryLang ?? undefined}>
          {name.secondary}
        </span>
      )}
      <span className="yn-org-type">{type}</span>
      <span className="so-tags">
        {themes.slice(0, 3).map((theme) => (
          <Tag key={theme}>{theme}</Tag>
        ))}
      </span>
    </button>
  );
}
