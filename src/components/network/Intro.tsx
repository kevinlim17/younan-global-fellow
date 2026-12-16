import { useLang } from '../../i18n/context.ts';
import type { Scope, ShownPlace } from '../../globe/types.ts';
import ScopeFilter from './ScopeFilter.tsx';
import '../../styles/intro.css';

interface Props {
  places: ShownPlace[];
  scope: Scope;
  onScopeChange: (scope: Scope) => void;
  /** Hidden behind the globe, which slides over it while a place is open. */
  isFaded: boolean;
}

export default function Intro({ places, scope, onScopeChange, isFaded }: Props) {
  const { t } = useLang();
  const orgCount = places.reduce((sum, place) => sum + place.shown.length, 0);

  return (
    <section className={`yn-intro${isFaded ? ' is-open' : ''}`}>
      <h1 className="yn-title">{t.heading}</h1>
      <p className="yn-lede">
        {t.description}
        <br />
        {t.globeHint}
      </p>
      <ScopeFilter scope={scope} onChange={onScopeChange} />
      <div className="yn-legend">
        <span><i className="is-org" aria-hidden="true" />{t.organizations(orgCount)}</span>
        <span><i className="is-place" aria-hidden="true" />{t.places(places.length)}</span>
      </div>
    </section>
  );
}
