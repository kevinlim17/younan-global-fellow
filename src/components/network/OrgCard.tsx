import { Tag } from '../../design/index.tsx';
import { useLang } from '../../i18n/context.ts';
import { namesIn } from '../../i18n/text.ts';
import type { Org } from '../../globe/types.ts';

/** An organization in the list; opens its details. */
export default function OrgCard({ org, onOpen }: { org: Org; onOpen: () => void }) {
  const { lang } = useLang();
  const { name } = org;
  const [mainName, otherName] = namesIn(lang, name);
  const type = org.type[lang];
  const themes: string[] = org.themes[lang];
  return (
    <button type="button" className="yn-org" onClick={onOpen}>
      <span className="yn-org-name">{mainName}</span>
      {otherName && (
        <span className="yn-org-local" lang={otherName === name.primary ? 'en' : (name.secondaryLang ?? undefined)}>
          {otherName}
        </span>
      )}
      {type && <span className="yn-org-type">{type}</span>}
      {themes.length > 0 && (
        <span className="so-tags">
          {themes.slice(0, 3).map((theme) => (
            <Tag key={theme}>{theme}</Tag>
          ))}
        </span>
      )}
    </button>
  );
}
