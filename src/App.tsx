import { useEffect, useState } from 'react';
import { useStore } from './lib/store';
import Home from './pages/Home';
import Talk from './pages/Talk';
import Capture from './pages/Capture';
import Missions from './pages/Missions';
import Timeline from './pages/Timeline';
import Ledger from './pages/Ledger';
import Knowledge from './pages/Knowledge';
import Tom from './pages/Tom';
import Settings, { sha256 } from './pages/Settings';
import Connections from './pages/Connections';

const ICONS: Record<string, string> = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  talk: 'M4 5h16v11H9l-5 4V5z',
  capture: 'M12 5v14M5 12h14',
  missions: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 5a4 4 0 100 8 4 4 0 000-8z',
  more: 'M4 6h16M4 12h16M4 18h16',
};
function Icon({ name }: { name: string }) {
  return (
    <svg className="ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const TABS = [
  { key: 'home', label: 'HOME' },
  { key: 'talk', label: 'TALK' },
  { key: 'capture', label: 'CAPTURE' },
  { key: 'missions', label: 'MISSIONS' },
  { key: 'more', label: 'MORE' },
];

const MORE = [
  { key: 'timeline', label: 'Life Timeline', desc: 'Chronological record of events and progress' },
  { key: 'ledger', label: 'Contribution Ledger', desc: 'Who did what — proposed, prepared, executed, verified' },
  { key: 'knowledge', label: 'Knowledge Bank', desc: 'Searchable shared knowledge, 10 categories' },
  { key: 'tom', label: 'Tom Development', desc: 'TOM ENGINE v2 and TOM-BLC knowledge intake' },
  { key: 'connections', label: 'Connections & sync', desc: 'Google sign-in, Command Center Drive sync, Calendar, Gemini key, handoffs' },
  { key: 'settings', label: 'Settings', desc: 'Export, import, DEMO data, privacy lock, delete all' },
];

function readHash(): string[] {
  const h = window.location.hash.replace(/^#\/?/, '');
  return h ? h.split('/') : ['home'];
}

export default function App() {
  const { data, saveError } = useStore();
  const [parts, setParts] = useState<string[]>(readHash);
  const [unlocked, setUnlocked] = useState(!data.settings.pinHash);
  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');

  useEffect(() => {
    const on = () => {
      setParts(readHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    const t = data.settings.theme;
    const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1216' : '#f6f7f9');
  }, [data.settings.theme]);

  const go = (r: string) => {
    window.location.hash = '/' + r;
  };

  if (!unlocked) {
    return (
      <main className="lock">
        <h1>BLC LIFE</h1>
        <p className="meta">Enter your PIN</p>
        <form onSubmit={async (e) => {
          e.preventDefault();
          if ((await sha256(pin)) === data.settings.pinHash) setUnlocked(true);
          else { setPinErr('Wrong PIN'); setPin(''); }
        }}>
          <input type="password" inputMode="numeric" autoFocus value={pin} onChange={(e) => setPin(e.target.value)} aria-label="PIN" />
          <button className="btn primary" type="submit">Unlock</button>
        </form>
        {pinErr && <p className="error">{pinErr}</p>}
        <p className="tiny">Forgot it? Clearing this site’s data in Chrome removes the PIN and all records.</p>
      </main>
    );
  }

  const [top, sub, id] = parts;
  let page;
  switch (top) {
    case 'talk': page = <Talk />; break;
    case 'capture': page = <Capture go={go} />; break;
    case 'missions': page = <Missions openId={sub} go={go} />; break;
    case 'more':
      switch (sub) {
        case 'timeline': page = <Timeline openId={id} go={go} />; break;
        case 'ledger': page = <Ledger />; break;
        case 'knowledge': page = <Knowledge />; break;
        case 'tom': page = <Tom />; break;
        case 'settings': page = <Settings />; break;
        case 'connections': page = <Connections />; break;
        default:
          page = (
            <section>
              <header className="page-head"><h1>More</h1></header>
              <ul className="menu">
                {MORE.map((m) => (
                  <li key={m.key}><button onClick={() => go(`more/${m.key}`)}><b>{m.label}</b><small>{m.desc}</small><span aria-hidden>›</span></button></li>
                ))}
              </ul>
            </section>
          );
      }
      break;
    default: page = <Home go={go} />;
  }

  return (
    <div className="app">
      {saveError && <div className="save-error" role="alert">{saveError}</div>}
      <main className="content">
        {top === 'more' && sub && <button className="btn ghost back" onClick={() => go('more')}>‹ More</button>}
        {page}
      </main>
      <nav className="bottom-nav" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.key} className={top === t.key || (t.key === 'home' && !TABS.some((x) => x.key === top)) ? 'active' : ''} onClick={() => go(t.key)} aria-current={top === t.key ? 'page' : undefined}>
            <Icon name={t.key} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
