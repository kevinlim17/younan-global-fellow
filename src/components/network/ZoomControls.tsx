import { useLang } from '../../i18n/context.ts';
import GlobeHelp from './GlobeHelp.tsx';
import { InfoIcon, MinusIcon, PlusIcon } from './icons.tsx';

interface Props {
  canZoomIn: boolean;
  canZoomOut: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  isHelpOpen: boolean;
  onToggleHelp: () => void;
}

export default function ZoomControls({ canZoomIn, canZoomOut, onZoomIn, onZoomOut, isHelpOpen, onToggleHelp }: Props) {
  const { t } = useLang();
  return (
    <div className="yn-zoom">
      {isHelpOpen && <GlobeHelp />}
      <button type="button" aria-label={t.globe.zoomIn} onClick={onZoomIn} disabled={!canZoomIn}>
        <PlusIcon />
      </button>
      <button type="button" aria-label={t.globe.zoomOut} onClick={onZoomOut} disabled={!canZoomOut}>
        <MinusIcon />
      </button>
      <button type="button" className="yn-info-btn" aria-label={t.globe.howTo} aria-expanded={isHelpOpen} aria-controls="yn-info" onClick={onToggleHelp}>
        <InfoIcon />
      </button>
    </div>
  );
}
