import { Chip } from '../../design/index.tsx';
import { SCOPE_OPTIONS } from '../../globe/places.ts';
import { useLang } from '../../i18n/context.ts';
import type { Scope } from '../../globe/types.ts';

interface Props {
  scope: Scope;
  onChange: (scope: Scope) => void;
}

export default function ScopeFilter({ scope, onChange }: Props) {
  const { t } = useLang();
  return (
    <div className="yn-scopes" role="group" aria-label={t.filterByScope}>
      {SCOPE_OPTIONS.map((option) => (
        <Chip key={option.scope} active={option.scope === scope} count={option.count} onClick={() => onChange(option.scope)}>
          {t.scopes[option.scope]}
        </Chip>
      ))}
    </div>
  );
}
