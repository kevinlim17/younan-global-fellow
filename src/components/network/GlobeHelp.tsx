import { useLang } from '../../i18n/context.ts';

export default function GlobeHelp() {
  const { t } = useLang();
  return (
    <div id="yn-info" className="yn-info" role="note">
      <p className="yn-label">{t.globe.howTo}</p>
      {t.globe.help.map((line) => (
        <p key={line}>※ {line}</p>
      ))}
      <p className="yn-muted">{t.globe.mapData}</p>
    </div>
  );
}
