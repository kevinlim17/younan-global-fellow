import type { Org, ShownPlace } from '../../globe/types.ts';
import { useLang } from '../../i18n/context.ts';
import OrgCard from './OrgCard.tsx';

interface Props {
  place: ShownPlace;
  flag?: string;
  onOpenOrg: (org: Org) => void;
}

/** A place and the list of its organizations. */
export default function PlaceView({ place, flag, onOpenOrg }: Props) {
  const { lang, t } = useLang();
  return (
    <>
      <div className="yn-place-head">
        <h2>
          {flag && <img className="yn-flag-chip" src={flag} alt="" />}
          {place[lang]}
        </h2>
        <p className="yn-sub">{t.organizations(place.shown.length)}</p>
      </div>
      <div className="yn-org-list">
        {place.shown.map((org) => (
          <OrgCard key={org.id} org={org} onOpen={() => onOpenOrg(org)} />
        ))}
      </div>
    </>
  );
}
