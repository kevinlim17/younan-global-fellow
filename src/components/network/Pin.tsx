import type { CSSProperties } from 'react';
import { hasNoNationalOrgs } from '../../globe/places.ts';
import type { DiscPosition } from '../../globe/projection.ts';
import type { ShownPlace } from '../../globe/types.ts';
import { useLang } from '../../i18n/context.ts';
import PlantedFlag from './PlantedFlag.tsx';

interface Props {
  place: ShownPlace;
  at: DiscPosition;
  isOpen: boolean;
  isHovered: boolean;
  flag?: string;
  onOpen: () => void;
  onEnter: () => void;
  onLeave: () => void;
}

export function pinPosition({ nudge }: ShownPlace, at: DiscPosition): CSSProperties {
  return {
    left: `calc(${at.x.toFixed(3)}% + ${nudge[0]}px)`,
    top: `calc(${at.y.toFixed(3)}% + ${nudge[1]}px)`,
  };
}

/** Round button on a place, showing its number of organizations. */
export default function Pin({ place, at, isOpen, isHovered, flag, onOpen, onEnter, onLeave }: Props) {
  const { lang, t } = useLang();
  const className = ['yn-pin', hasNoNationalOrgs(place) && 'is-alt', isOpen && 'is-sel', isHovered && 'is-hover'].filter(Boolean).join(' ');
  const style = {
    ...pinPosition(place, at),
    opacity: Math.min(1, at.depth * 5), // fades out at the rim
    zIndex: Math.round(at.depth * 100) + (isOpen || isHovered ? 100 : 0),
  };

  return (
    <button
      type="button"
      className={className}
      style={style}
      aria-label={`${place[lang]}, ${t.organizations(place.shown.length)}`}
      onClick={onOpen}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
    >
      <i>{place.shown.length}</i>
      {isOpen && <PlantedFlag flag={flag} />}
    </button>
  );
}
