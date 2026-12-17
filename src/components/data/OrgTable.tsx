import { COUNTRIES, countryKey } from '../../data/countries.ts';
import { ORG_SCOPES, type Org } from '../../data/types.ts';
import { Chip, Tag } from '../../design/index.tsx';
import { useLang } from '../../i18n/context.ts';
import { dataMessages } from '../../i18n/dataMessages.ts';
import { EMPTY, namesIn } from '../../i18n/text.ts';

export const NO_FILTER = { query: '', country: '', scope: 'all' };
type Filter = typeof NO_FILTER;

interface Props {
  orgs: Org[];
  filter: Filter;
  onFilter: (filter: Filter) => void;
  onOpen: (id: number) => void;
  statusOf: (org: Org) => string[];
}

const normal = (text: string) => text.normalize('NFC').toLowerCase();

/** Everything the search looks at, in both languages. */
const searchText = ({ name, aliases, country, type, themes, representatives }: Org) =>
  normal(
    [
      name.primary, name.secondary, ...aliases, country.en, country.ko, type.en, type.ko, ...themes.en, ...themes.ko,
      ...representatives.people.flatMap((person) => [person.name.primary, person.name.secondary]),
    ].join('\n'),
  );

export default function OrgTable({ orgs, filter, onFilter, onOpen, statusOf }: Props) {
  const { lang, t: site } = useLang();
  const t = dataMessages[lang];
  const query = normal(filter.query.trim());
  // The scope chips count what the search and country leave.
  const found = orgs.filter((org) => (!filter.country || countryKey(org.country) === filter.country) && searchText(org).includes(query));
  const shown = found.filter((org) => filter.scope === 'all' || org.scope === filter.scope);

  return (
    <>
      <div className="yn-data-filters" role="search">
        <label>
          <span className="yn-label">{t.search}</span>
          <input type="search" value={filter.query} placeholder={t.searchHint} onChange={(event) => onFilter({ ...filter, query: event.target.value })} />
        </label>
        <label>
          <span className="yn-label">{t.country}</span>
          <select value={filter.country} onChange={(event) => onFilter({ ...filter, country: event.target.value })}>
            <option value="">{t.allCountries}</option>
            {COUNTRIES.map((country) => <option key={countryKey(country)} value={countryKey(country)}>{country[lang]}</option>)}
          </select>
        </label>
        <div role="group" aria-label={t.scope} className="yn-data-scopes">
          {['all', ...ORG_SCOPES].map((scope) => (
            <Chip
              key={scope}
              active={scope === filter.scope}
              count={found.filter((org) => scope === 'all' || org.scope === scope).length}
              onClick={() => onFilter({ ...filter, scope })}
            >
              {site.scopes[scope]}
            </Chip>
          ))}
        </div>
      </div>

      <p className="yn-label" role="status">{shown.length ? t.shown(shown.length, orgs.length) : t.noMatch}</p>
      {shown.length > 0 && (
        <div className="yn-data-table">
          <table>
            <thead>
              <tr>{Object.entries(t.columns).map(([key, label]) => <th key={key} scope="col">{label}</th>)}</tr>
            </thead>
            <tbody>
              {shown.map((org) => {
                const [mainName, otherName] = namesIn(lang, org.name);
                return (
                  // The button is the control for keyboards and screen readers; the rest of the row is only a larger target for the mouse.
                  <tr key={org.id} onClick={() => onOpen(org.id)}>
                    <th scope="row">
                      <button type="button" id={`yn-row-${org.id}`} className="yn-data-link">{mainName || t.unnamed}</button>
                      {otherName && <span className="yn-muted">{otherName}</span>}
                    </th>
                    <td>{org.country[lang]}</td>
                    <td>{site.scopes[org.scope]}</td>
                    <td>{org.type[lang] ?? EMPTY}</td>
                    <td><div className="so-tags">{statusOf(org).map((status) => <Tag key={status}>{status}</Tag>)}</div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
