import { hasNoNationalOrgs } from '../../globe/places.ts';
import type { Org, ShownPlace } from '../../globe/types.ts';
import { useLang } from '../../i18n/context.ts';
import { namesIn } from '../../i18n/text.ts';
import { BackIcon, CloseIcon } from './icons.tsx';
import OrgDetail from './OrgDetail.tsx';
import PlaceView from './PlaceView.tsx';
import '../../styles/panel.css';

interface Props {
  place: ShownPlace;
  /** The organization to show in detail; without it the panel lists all of the place's organizations. */
  org?: Org;
  flag?: string;
  onBack: () => void;
  onClose: () => void;
  onOpenOrg: (org: Org) => void;
}

export default function Panel({ place, org, flag, onBack, onClose, onOpenOrg }: Props) {
  const { lang, t } = useLang();
  const cameFromList = org && place.shown.length > 1;

  return (
    <aside className="yn-panel" aria-label={org ? namesIn(lang, org.name)[0] : place[lang]} onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <div className="yn-panel-head">
        {cameFromList ? (
          <button type="button" className="yn-ghost" onClick={onBack}>
            <BackIcon />
            {place[lang]}
          </button>
        ) : (
          <span className="yn-kicker">{t.scopes[hasNoNationalOrgs(place) ? place.shown[0].scope : 'national']}</span>
        )}
        <button type="button" className="yn-close" aria-label={t.org.close} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>
      <div className="yn-panel-body">
        {org ? <OrgDetail org={org} place={place} /> : <PlaceView place={place} flag={flag} onOpenOrg={onOpenOrg} />}
      </div>
    </aside>
  );
}
