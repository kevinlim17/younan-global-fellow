import type { Org } from './types.ts';
import { findProblems } from './validate.ts';

const KEY = 'yn-organizations-draft';

/** Unexported edits, with the published text they started from. */
interface Draft {
  version: 1;
  startedFrom: string;
  orgs: Org[];
}

/** null when there is no draft, or none that can be read. */
export function loadDraft(): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Draft | null;
    if (draft?.version !== 1) return null;
    findProblems(draft.orgs); // reads every field, so it throws if something other than organizations was stored
    return draft;
  } catch {
    return null;
  }
}

/** Returns whether it worked: storage can be full or turned off. `orgs` null removes the draft. */
// ponytail: one draft per browser, the last tab to edit wins; listen to the `storage` event if people edit in two tabs.
export function saveDraft(startedFrom: string, orgs: Org[] | null): boolean {
  try {
    if (orgs) localStorage.setItem(KEY, JSON.stringify({ version: 1, startedFrom, orgs } satisfies Draft));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
