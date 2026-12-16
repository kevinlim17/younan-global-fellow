import type { DiscPosition } from '../../globe/projection.ts';
import type { ShownPlace } from '../../globe/types.ts';
import { useLang } from '../../i18n/context.ts';
import { pinPosition } from './Pin.tsx';

/** Name and count above the hovered pin. */
export default function PinTip({ place, at }: { place: ShownPlace; at: DiscPosition }) {
  const { lang, t } = useLang();
  return (
    <div className="yn-tip" style={pinPosition(place, at)}>
      <b>{place[lang]}</b>
      <span>{t.organizations(place.shown.length)}</span>
    </div>
  );
}
