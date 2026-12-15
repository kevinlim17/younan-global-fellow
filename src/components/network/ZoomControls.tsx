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
  return (
    <div className="yn-zoom">
      {isHelpOpen && <GlobeHelp />}
      <button type="button" aria-label="Zoom in" onClick={onZoomIn} disabled={!canZoomIn}>
        <PlusIcon />
      </button>
      <button type="button" aria-label="Zoom out" onClick={onZoomOut} disabled={!canZoomOut}>
        <MinusIcon />
      </button>
      <button type="button" className="yn-info-btn" aria-label="How to use the globe" aria-expanded={isHelpOpen} aria-controls="yn-info" onClick={onToggleHelp}>
        <InfoIcon />
      </button>
    </div>
  );
}
