import type { DiscPosition } from '../../globe/projection.ts';
import type { ShownPlace } from '../../globe/types.ts';
import { countOrganizations } from './format.ts';
import { pinPosition } from './Pin.tsx';

/** Name and count above the hovered pin. */
export default function PinTip({ place, at }: { place: ShownPlace; at: DiscPosition }) {
  return (
    <div className="yn-tip" style={pinPosition(place, at)}>
      <b>{place.en}</b>
      <span>{countOrganizations(place.shown.length)}</span>
    </div>
  );
}
