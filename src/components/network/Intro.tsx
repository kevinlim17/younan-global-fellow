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
  const orgCount = places.reduce((sum, place) => sum + place.shown.length, 0);

  return (
    <section className={`yn-intro${isFaded ? ' is-open' : ''}`}>
      <h1 className="yn-title">Asia’s NextGen Democracy Movements &amp;&nbsp;Initiatives</h1>
      <p className="yn-lede">
        Youth-led organizations working for democracy and political participation across Asia.
        <br />
        Turn the globe, hover a country to light up its borders, and click it to meet its organizations.
      </p>
      <ScopeFilter scope={scope} onChange={onScopeChange} />
      <div className="yn-legend">
        <span><i className="is-org" aria-hidden="true" />{orgCount} organizations</span>
        <span><i className="is-place" aria-hidden="true" />{places.length} countries &amp; regions</span>
      </div>
    </section>
  );
}
