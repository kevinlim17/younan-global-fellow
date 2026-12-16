import { useLang } from '../../i18n/context.ts';
import type { DiscPosition } from '../../globe/projection.ts';
import type { Arc } from '../../globe/types.ts';

/** Marks the country a diaspora organization works from. */
export default function BaseMarker({ country, at }: { country: Arc['base']; at: DiscPosition }) {
  const { lang, t } = useLang();
  return (
    <div className="yn-base" style={{ left: `${at.x.toFixed(3)}%`, top: `${at.y.toFixed(3)}%` }}>
      <i />
      <span>{t.globe.base(country[lang])}</span>
    </div>
  );
}
