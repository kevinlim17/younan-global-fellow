import { useRef, useState } from 'react';
import { placesInScope } from '../../globe/places.ts';
import { LangContext } from '../../i18n/context.ts';
import { messages, type Lang } from '../../i18n/messages.ts';
import type { Org, Scope, ShownPlace } from '../../globe/types.ts';
import Globe from './Globe.tsx';
import Intro from './Intro.tsx';
import Panel from './Panel.tsx';
import '../../styles/network.css';

interface Props {
  lang: Lang;
  /** Flag images by ISO code, from globe/flags.ts. */
  flags: Record<string, string>;
}

/** The main section: intro and scope filter, the globe, and the panel of the open place. */
export default function Network({ lang, flags }: Props) {
  const [scope, setScope] = useState<Scope>('all');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [openOrgId, setOpenOrgId] = useState<number | null>(null);
  const globe = useRef<Globe>(null);

  const places = placesInScope(scope);
  const openPlace = places.find((place) => place.key === openKey);
  const openOrg = openPlace?.shown.find((org) => org.id === openOrgId);

  function open(place: ShownPlace) {
    setOpenKey(place.key);
    setOpenOrgId(place.shown.length === 1 ? place.shown[0].id : null); // a single organization needs no list
    globe.current?.aimAt(place, place.shown);
  }

  function openOrganization(place: ShownPlace, org: Org) {
    setOpenOrgId(org.id);
    globe.current?.aimAt(place, [org]);
  }

  function close() {
    setOpenKey(null);
    setOpenOrgId(null);
    globe.current?.release();
  }

  function changeScope(next: Scope) {
    setScope(next);
    const staysVisible = placesInScope(next).some((place) => place.key === openKey);
    if (openKey && !staysVisible) close();
  }

  return (
    <LangContext value={lang}>
      <main className="yn-main">
        <Intro places={places} scope={scope} onScopeChange={changeScope} isFaded={!!openPlace} />
        <section className="yn-globe-col" aria-label={messages[lang].globe.section}>
          <Globe ref={globe} places={places} openPlace={openPlace} openOrg={openOrg} flags={flags} onOpen={open} />
          {openPlace && (
            <Panel
              place={openPlace}
              org={openOrg}
              flag={flags[openPlace.code ?? '']}
              onBack={() => open(openPlace)}
              onClose={close}
              onOpenOrg={(org) => openOrganization(openPlace, org)}
            />
          )}
        </section>
      </main>
    </LangContext>
  );
}
