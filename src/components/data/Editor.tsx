import { useEffect, useMemo, useRef, useState } from 'react';
import { loadDraft, saveDraft } from '../../data/draft.ts';
import { newOrg, serialize, slugFor } from '../../data/edit.ts';
import type { Org } from '../../data/types.ts';
import { findProblems } from '../../data/validate.ts';
import { Button, Tag } from '../../design/index.tsx';
import { useLang } from '../../i18n/context.ts';
import { dataMessages, fieldLabel } from '../../i18n/dataMessages.ts';
import OrgForm from './OrgForm.tsx';
import OrgTable, { NO_FILTER } from './OrgTable.tsx';

/** The unexported edits of this browser: what they are, and whether they were started from older published data. */
function startingPoint(published: Org[], publishedText: string) {
  const draft = loadDraft();
  if (!draft || serialize(draft.orgs) === publishedText) return { orgs: published, isOutdated: false };
  return { orgs: draft.orgs, isOutdated: draft.startedFrom !== publishedText };
}

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'organizations.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Moves to a field of the open form, opening the topic it is in. */
function showField(path: string) {
  const field = document.querySelector<HTMLElement>(`[data-path="${path}"]`);
  const topic = field?.closest('details');
  if (topic) topic.open = true;
  field?.focus({ preventScroll: true });
  field?.scrollIntoView({ block: 'center' });
}

/** List, form, draft and export. */
export default function Editor({ published, flags }: { published: Org[]; flags: Record<string, string> }) {
  const { lang } = useLang();
  const t = dataMessages[lang];
  const publishedText = useMemo(() => serialize(published), [published]);
  const publishedById = useMemo(() => new Map(published.map((org) => [org.id, JSON.stringify(org)])), [published]);

  const [start] = useState(() => startingPoint(published, publishedText));
  const [orgs, setOrgs] = useState(start.orgs);
  const [isOutdated, setIsOutdated] = useState(start.isOutdated);
  const [openId, setOpenId] = useState<number | null>(null);
  const [filter, setFilter] = useState(NO_FILTER);
  const [isSaved, setIsSaved] = useState(true);
  const [exportState, setExportState] = useState<'none' | 'done' | 'blocked'>('none');
  const listScroll = useRef(0);
  const lastOpenId = useRef<number | null>(null);
  const fieldToShow = useRef<string | null>(null);

  const problems = useMemo(() => findProblems(orgs), [orgs]);
  const isNew = (org: Org) => !publishedById.has(org.id);
  const isEdited = (org: Org) => !isNew(org) && publishedById.get(org.id) !== JSON.stringify(org);
  const added = orgs.filter(isNew).length;
  const edited = orgs.filter(isEdited).length;
  const deleted = published.length - (orgs.length - added);
  const changeCount = added + edited + deleted;
  const openOrg = orgs.find((org) => org.id === openId);
  const nameOf = (id: number) => orgs.find((org) => org.id === id)?.name.primary || t.unnamed;

  // Until the person has chosen between their edits and newer published data, the stored draft is left as it is.
  useEffect(() => {
    if (!isOutdated) setIsSaved(saveDraft(publishedText, serialize(orgs) === publishedText ? null : orgs));
  }, [orgs, isOutdated, publishedText]);

  // Going into a form starts at its top; coming back returns to the same row.
  useEffect(() => {
    if (openId !== null) {
      lastOpenId.current = openId;
      const heading = document.getElementById('yn-org-heading');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: 'nearest' });
      if (fieldToShow.current) showField(fieldToShow.current);
      fieldToShow.current = null;
    } else if (lastOpenId.current !== null) {
      window.scrollTo({ top: listScroll.current, behavior: 'instant' });
      document.getElementById(`yn-row-${lastOpenId.current}`)?.focus({ preventScroll: true });
    }
  }, [openId]);

  function open(id: number) {
    if (openId === null) listScroll.current = window.scrollY;
    setOpenId(id);
  }

  /** Opens the organization at the field with the problem. */
  function openAt(id: number, path: string) {
    if (id === openId) return showField(path);
    fieldToShow.current = path;
    open(id);
  }

  function change(next: Org[]) {
    setOrgs(next);
    setExportState((state) => (state === 'done' ? 'none' : state));
  }

  function changeOrg(next: Org) {
    const org = isNew(next) ? { ...next, slug: slugFor(next, orgs) } : next; // published slugs stay as they are
    change(orgs.map((other) => (other.id === org.id ? org : other)));
  }

  function add() {
    const org = newOrg(orgs, published);
    change([...orgs, org]);
    open(org.id);
  }

  function remove(org: Org) {
    if (!window.confirm(t.confirmRemove(nameOf(org.id)))) return;
    change(orgs.filter((other) => other !== org));
    setOpenId(null);
  }

  function loadPublished() {
    change(published);
    setIsOutdated(false);
    setOpenId(null);
    setExportState('none');
  }

  function exportJson() {
    if (problems.length || !orgs.length) return setExportState('blocked');
    download(serialize(orgs));
    setExportState('done');
  }

  const tagsOf = (org: Org) => (
    <>
      {isNew(org) && <Tag className="is-new">{t.status.new}</Tag>}
      {isEdited(org) && <Tag className="is-edited">{t.status.edited}</Tag>}
      {problems.some(({ id }) => id === org.id) && <Tag className="is-problem">{t.status.problem}</Tag>}
    </>
  );

  const changes = (
    <p className="yn-data-changes" role="status">
      <b>{t.changes.label}</b>
      {changeCount === 0 && <span className="yn-muted">{t.changes.none}</span>}
      {Object.entries({ edited, added, deleted }).map(([kind, count]) => count > 0 && <Tag key={kind}>{t.changes[kind as 'edited']} {count}</Tag>)}
    </p>
  );

  if (isOutdated) {
    return (
      <>
        <h1>{t.title}</h1>
        <section className="yn-data-notice" role="alert">
          <h2>{t.conflict.title}</h2>
          <p>{t.conflict.text}</p>
          {changes}
          <div className="yn-data-actions">
            <Button variant="primary" onClick={() => setIsOutdated(false)}>{t.conflict.keep}</Button>
            <Button onClick={loadPublished}>{t.conflict.load}</Button>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="yn-data-head">
        <div>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
          {changes}
        </div>
        <div className="yn-data-actions">
          <Button onClick={() => window.confirm(t.confirmReset(changeCount)) && loadPublished()} disabled={!changeCount}>{t.reset}</Button>
          <Button onClick={add}>{t.add}</Button>
          <Button variant="primary" onClick={exportJson}>{t.exportJson}</Button>
        </div>
      </div>

      {!isSaved && <p className="yn-data-notice yn-data-error" role="alert">{t.saveFailed}</p>}
      {exportState === 'done' && <p className="yn-data-notice" role="status">{t.exported}</p>}
      {exportState === 'blocked' && !orgs.length && <p className="yn-data-notice" role="alert">{t.empty}</p>}
      {exportState === 'blocked' && problems.length > 0 && (
        <section className="yn-data-notice" role="alert">
          <h2>{t.blocked}</h2>
          <ul>
            {problems.map(({ id, path, kind }) => (
              <li key={`${id} ${path} ${kind}`}>
                <button type="button" className="yn-data-link" onClick={() => openAt(id, path)}>{nameOf(id)}</button> · {fieldLabel(t, path)}: {t.problems[kind]}
              </li>
            ))}
          </ul>
        </section>
      )}

      {openOrg ? (
        <OrgForm
          key={openOrg.id}
          org={openOrg}
          problems={problems.filter(({ id }) => id === openOrg.id)}
          tags={tagsOf(openOrg)}
          onChange={changeOrg}
          onDelete={() => remove(openOrg)}
          onBack={() => setOpenId(null)}
        />
      ) : (
        <OrgTable
          orgs={orgs}
          flags={flags}
          filter={filter}
          onFilter={setFilter}
          onOpen={open}
          tagsOf={tagsOf}
        />
      )}
    </>
  );
}
