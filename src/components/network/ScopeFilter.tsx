import { Chip } from '../../design/index.tsx';
import { SCOPE_OPTIONS } from '../../globe/places.ts';
import type { Scope } from '../../globe/types.ts';

interface Props {
  scope: Scope;
  onChange: (scope: Scope) => void;
}

export default function ScopeFilter({ scope, onChange }: Props) {
  return (
    <div className="yn-scopes" role="group" aria-label="Filter by scope">
      {SCOPE_OPTIONS.map((option) => (
        <Chip key={option.scope} active={option.scope === scope} count={option.count} onClick={() => onChange(option.scope)}>
          {option.label}
        </Chip>
      ))}
    </div>
  );
}
