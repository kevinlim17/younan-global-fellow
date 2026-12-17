import { useEffect, useState } from 'react';
import storedPassword from '../../data/password.json';
import { isPassword } from '../../data/password.ts';
import type { Org } from '../../data/types.ts';
import { Button } from '../../design/index.tsx';
import { LangContext } from '../../i18n/context.ts';
import { dataMessages } from '../../i18n/dataMessages.ts';
import type { Lang } from '../../i18n/messages.ts';
import Editor from './Editor.tsx';
import '../../styles/data.css';

const UNLOCKED = 'yn-data-unlocked';

/** Open until the tab is closed, or until the password changes. */
const isUnlocked = () => storedPassword.hash !== '' && sessionStorage.getItem(UNLOCKED) === storedPassword.hash;

/** The data page: asks for the password, then loads the data into the editor. */
export default function DataPage({ lang, flags }: { lang: Lang; flags: Record<string, string> }) {
  const t = dataMessages[lang];
  const [unlocked, setUnlocked] = useState(isUnlocked);
  const [published, setPublished] = useState<Org[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!unlocked) return;
    import('../../data/organizations.ts').then(({ ORGS }) => setPublished(ORGS), () => setHasFailed(true));
  }, [unlocked]);

  function unlock() {
    sessionStorage.setItem(UNLOCKED, storedPassword.hash);
    setUnlocked(true);
  }

  return (
    <LangContext value={lang}>
      <main className="yn-data">
        {!published && <h1>{t.title}</h1>}
        {!unlocked && <Lock lang={lang} onUnlock={unlock} />}
        {hasFailed && <p role="alert">{t.lock.failed}</p>}
        {published && <Editor published={published} flags={flags} />}
      </main>
    </LangContext>
  );
}

function Lock({ lang, onUnlock }: { lang: Lang; onUnlock: () => void }) {
  const t = dataMessages[lang].lock;
  const [password, setPassword] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'wrong'>('idle');

  if (!storedPassword.hash) return <p className="yn-data-notice">{t.notSet}</p>;

  async function submit(event: { preventDefault(): void }) {
    event.preventDefault();
    setState('checking');
    if (await isPassword(password, storedPassword)) onUnlock();
    else setState('wrong');
  }

  return (
    <form className="yn-data-lock" onSubmit={submit}>
      <label htmlFor="yn-password">{t.label}</label>
      <div>
        <input
          id="yn-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={state === 'wrong'}
          aria-describedby="yn-password-error"
        />
        <Button type="submit" variant="primary" disabled={state === 'checking'}>
          {state === 'checking' ? t.checking : t.open}
        </Button>
      </div>
      <p id="yn-password-error" className="yn-data-error" role="alert">
        {state === 'wrong' && t.wrong}
      </p>
    </form>
  );
}
