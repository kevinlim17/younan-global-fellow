import type { DiscPosition } from '../../globe/projection.ts';

/** Marks the country a diaspora organization works from. */
export default function BaseMarker({ country, at }: { country: string; at: DiscPosition }) {
  return (
    <div className="yn-base" style={{ left: `${at.x.toFixed(3)}%`, top: `${at.y.toFixed(3)}%` }}>
      <i />
      <span>{`Base · ${country}`}</span>
    </div>
  );
}
