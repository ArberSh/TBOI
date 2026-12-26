import { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HINT_ICONS } from './BossHintIcons';
import ALL_BOSSES from './bosses.json';
import { DateNav, Pedestal, Room, SiteFooter, SiteHeader } from './Room';
import GameGuide from './GameGuide';
import HelpButton from './HelpButton';
import BfIntroModal from './BfIntroModal';
import './BossFinder.css';

const CONFETTI_COLORS = [
  '#f0b840', '#5ddb6a', '#e05c5c', '#60c8f0', '#c86af0',
  '#f07840', '#f0e040', '#40f0c8', '#f040a0',
];

function createParticles(W, H) {
  return Array.from({ length: 120 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H * 0.4 - H * 0.1,
    vx: (Math.random() - 0.5) * 6,
    vy: Math.random() * 4 + 2,
    rot: Math.random() * Math.PI * 2,
    rotV: (Math.random() - 0.5) * 0.3,
    w: Math.random() * 10 + 5,
    h: Math.random() * 5 + 3,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    alpha: 1,
  }));
}

const BOSS_POOL = ALL_BOSSES.filter(b => !b.needs_review);
const MAX_GUESSES = 6;

function getTodayKey() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
}

function getDayIndex(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(2024, 0, 1)) / 86_400_000);
}

function shiftDate(dateKey, delta) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + delta));
  const pad = n => String(n).padStart(2, '0');
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

function hashStr(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return h >>> 0;
}

function mulberry32(seed) {
  let s = seed;
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Returns exactly 6 hints: 5 from pool (type-capped at 2, order-preserved) + flavor last.
function selectDailyHints(hints, dateKey) {
  const pool   = hints.slice(0, -1);
  const flavor = hints[hints.length - 1];
  if (pool.length <= 5) return hints;

  const rng   = mulberry32(hashStr(dateKey + '|hints'));
  const order = pool.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const typeCounts = {};
  const picks = [];
  for (const idx of order) {
    if (picks.length >= 5) break;
    const h = pool[idx];
    const n = typeCounts[h.type] ?? 0;
    if (n < 2) { picks.push({ h, idx }); typeCounts[h.type] = n + 1; }
  }

  picks.sort((a, b) => a.idx - b.idx);
  return [...picks.map(p => p.h), flavor];
}

function getTimeUntilMidnightUTC() {
  const now = new Date();
  const midnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const diff = midnight - now;
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  const pad = n => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function loadState(dateKey) {
  try {
    const s = JSON.parse(localStorage.getItem(`bossFinderState_${dateKey}`) || '{}');
    if (s.date === dateKey) return s;
  } catch {
    return null;
  }
  return null;
}

function saveState(dateKey, partial) {
  localStorage.setItem(`bossFinderState_${dateKey}`, JSON.stringify({ ...partial, date: dateKey }));
}

function loadStreak() {
  try {
    return JSON.parse(localStorage.getItem('bossFinderStreak') || '{}');
  } catch { return {}; }
}

export default function BossFinder() {
  const todayKey = getTodayKey();
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const boss = BOSS_POOL[getDayIndex(selectedDateKey) % BOSS_POOL.length];
  const isToday = selectedDateKey === todayKey;

  const selectedHints = useMemo(
    () => selectDailyHints(boss.hints, selectedDateKey),
    [boss, selectedDateKey]
  );
  const earliestKey = useMemo(() => shiftDate(todayKey, -15), [todayKey]);

  const init = loadState(todayKey);
  const [wrongGuesses, setWrongGuesses] = useState(init?.wrongGuesses ?? []);
  const [won, setWon]                   = useState(init?.won ?? false);
  const [input, setInput]               = useState('');
  const [hlIndex, setHlIndex]           = useState(-1);
  const [shake, setShake]               = useState(false);
  const [copied, setCopied]             = useState(false);
  const [countdown, setCountdown]       = useState(getTimeUntilMidnightUTC);
  const [showConfetti, setShowConfetti] = useState(false);

  const [streak, setStreak] = useState(() => {
    const stored = loadStreak();
    const { lastPlayedDate, streak: saved = 0 } = stored;
    if (!lastPlayedDate) return 0;
    const yesterday = shiftDate(todayKey, -1);
    if (lastPlayedDate === todayKey || lastPlayedDate === yesterday) return saved;
    return 0;
  });

  const inputRef = useRef(null);
  const confettiRef = useRef(null);
  const rafRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    const s = loadState(selectedDateKey);
    setWrongGuesses(s?.wrongGuesses ?? []);
    setWon(s?.won ?? false);
    setInput(''); setHlIndex(-1);
    setShowConfetti(false);
  }, [selectedDateKey]);

  useEffect(() => {
    const timer = setInterval(() => setCountdown(getTimeUntilMidnightUTC()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hintsRevealed = Math.min(wrongGuesses.length + 1, selectedHints.length);
  const lost    = !won && wrongGuesses.length >= MAX_GUESSES;
  const gameOver = won || lost;

  useEffect(() => {
    saveState(selectedDateKey, { wrongGuesses, won });
  }, [wrongGuesses, won, selectedDateKey]);

  useEffect(() => {
    if (!gameOver || !isToday) return;
    const stored = loadStreak();
    if (stored.lastPlayedDate === todayKey) return;
    const yesterday = shiftDate(todayKey, -1);
    const base = stored.lastPlayedDate === yesterday ? (stored.streak ?? 0) : 0;
    const newStreak = won ? base + 1 : 0;
    localStorage.setItem('bossFinderStreak', JSON.stringify({ lastPlayedDate: todayKey, streak: newStreak }));
    setStreak(newStreak);
  }, [gameOver, isToday, won, todayKey]);

  useEffect(() => {
    if (!gameOver) return;
    setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  }, [gameOver]);

  useEffect(() => {
    if (!showConfetti) return;
    const canvas = confettiRef.current;
    if (!canvas) return;
    const W = canvas.width = window.innerWidth;
    const H = canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    let particles = createParticles(W, H);
    const animate = () => {
      ctx.clearRect(0, 0, W, H);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.rot += p.rotV;
        p.vy += 0.12; p.alpha -= 0.007;
        if (p.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      particles = particles.filter(p => p.alpha > 0);
      if (particles.length > 0) rafRef.current = requestAnimationFrame(animate);
      else ctx.clearRect(0, 0, W, H);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [showConfetti]);

  const guessedSet = useMemo(
    () => new Set(wrongGuesses.map(g => g.toLowerCase())),
    [wrongGuesses]
  );

  const suggestions = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return [];
    return ALL_BOSSES
      .filter(b => {
        if (guessedSet.has(b.name.toLowerCase())) return false;
        return [b.name, ...(b.alt_names ?? [])].some(n => n.toLowerCase().includes(q));
      })
      .sort((a, b) => {
        const aStart = [a.name, ...(a.alt_names ?? [])].some(n => n.toLowerCase().startsWith(q));
        const bStart = [b.name, ...(b.alt_names ?? [])].some(n => n.toLowerCase().startsWith(q));
        return (bStart ? 1 : 0) - (aStart ? 1 : 0);
      })
      .slice(0, 8);
  }, [input, guessedSet]);

  const submitGuess = (name) => {
    if (gameOver) return;
    const lower = name.toLowerCase().trim();
    const bossNames = [boss.name, ...(boss.alt_names ?? [])].map(n => n.toLowerCase());
    if (bossNames.includes(lower)) {
      setWon(true);
      setShowConfetti(true);
    } else {
      if (guessedSet.has(lower)) return;
      setWrongGuesses(prev => [...prev, name]);
      setShake(true);
      setTimeout(() => setShake(false), 420);
    }
    setInput('');
    setHlIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHlIndex(i => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHlIndex(i => Math.max(i - 1, -1)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (hlIndex >= 0 && suggestions[hlIndex]) {
        submitGuess(suggestions[hlIndex].name);
      } else {
        // Some boss names are exact prefixes of others (e.g. "Loki" vs
        // "Lokii"), so suggestions[0] isn't always what was typed —
        // prefer an exact match over the dropdown's first entry.
        const typed = input.trim().toLowerCase();
        const exactMatch = suggestions.find(b =>
          [b.name, ...(b.alt_names ?? [])].some(n => n.toLowerCase() === typed)
        );
        if (exactMatch) submitGuess(input.trim());
        else if (suggestions.length > 0) submitGuess(suggestions[0].name);
      }
    } else if (e.key === 'Escape') { setInput(''); setHlIndex(-1); }
  };

  const navigateDay = (delta) => {
    const next = shiftDate(selectedDateKey, delta);
    if (next >= earliestKey && next <= todayKey) setSelectedDateKey(next);
  };

  const handleShare = () => {
    const total = wrongGuesses.length + (won ? 1 : 0);
    const grid = [
      ...wrongGuesses.map(() => '🟥'),
      ...(won ? ['🟩'] : ['💀']),
    ].join(' ');
    const resultLine = won
      ? wrongGuesses.length === 0 ? `First try. isaac god.`
        : wrongGuesses.length <= 2 ? `${total}/${MAX_GUESSES} — solid.`
        : `${total}/${MAX_GUESSES} — needed most of the hints.`
      : `X/${MAX_GUESSES} — fully revealed and still clueless.`;
    const streakLine = streak > 0 ? `🔥 ${streak} day streak.` : '';
    navigator.clipboard.writeText(
      [`👹 TBOI Boss Finder — ${selectedDateKey}`, '', resultLine, ...(streakLine ? [streakLine] : []), '', grid, '', 'https://isaacarcade.com'].join('\n')
    ).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  return (
    <div className="page">
      <BfIntroModal />
      <canvas ref={confettiRef} className="confetti" />
      <SiteHeader currentPage="bf" current={{ done: gameOver, won }} streak={streak} />

      <Room>
        <div className="game-head">
          <div className="game-title">
            <h1 className="title">Boss Finder</h1>
            <HelpButton game="bf" title="Boss Finder" />
          </div>
          <DateNav
            dateKey={selectedDateKey}
            isToday={isToday}
            isEarliest={selectedDateKey <= earliestKey}
            onMove={navigateDay}
            onToday={() => setSelectedDateKey(todayKey)}
          />
        </div>
        <p className="lead">
          Name the boss from how it fights. Each wrong guess gives you another
          clue.
        </p>

        <div className="game">
          <Pedestal lit={gameOver} className="bf-pedestal">
            {gameOver && boss.image
              ? <img src={boss.image} alt={boss.name} />
              : <span className="bf-unknown" aria-hidden="true">?</span>}
          </Pedestal>

          <div className="panel">
            {gameOver && (
              <>
                <p className={won ? 'won' : 'lost'}>
                  {!won ? 'Out of guesses. It was'
                    : wrongGuesses.length === 0 ? 'First try! It is'
                    : `Solved in ${wrongGuesses.length + 1} guesses. It is`}
                </p>
                <p className="answer">{boss.name}</p>
                {isToday && <p>Next boss in <strong>{countdown}</strong></p>}
                <div className="btn-row">
                  <button ref={endRef} className="btn" onClick={handleShare}>
                    {copied ? 'Copied' : 'Copy result'}
                  </button>
                  <a className="btn btn--quiet" href={boss.wiki} target="_blank" rel="noreferrer">Wiki page</a>
                  <button className="btn btn--quiet" onClick={() => navigateDay(-1)} disabled={selectedDateKey <= earliestKey}>
                    Previous day
                  </button>
                </div>
              </>
            )}

            {!gameOver && (
              <div className={`field${shake ? ' shake' : ''}`}>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={e => { setInput(e.target.value); setHlIndex(-1); }}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a boss name"
                  aria-label="Boss name"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
                {suggestions.length > 0 && (
                  <ul className="options">
                    {suggestions.map((b, i) => (
                      <li
                        key={b.id}
                        className={`option${i === hlIndex ? ' option--on' : ''}`}
                        onMouseDown={e => { e.preventDefault(); submitGuess(b.name); }}
                      >
                        {b.name}
                        {b.alt_names?.length ? <small>also {b.alt_names.join(', ')}</small> : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <ul className="bf-clues">
              {selectedHints.slice(0, hintsRevealed).map((hint, i) => {
                const icon = HINT_ICONS[hint.type] ?? { label: hint.type, color: '#999' };
                return (
                  <li key={i} style={{ '--clue': icon.color }}>
                    <strong>{icon.label}</strong>
                    <span>{hint.text}</span>
                  </li>
                );
              })}
            </ul>

            {!gameOver && (
              <p>
                {MAX_GUESSES - wrongGuesses.length}{' '}
                {MAX_GUESSES - wrongGuesses.length === 1 ? 'guess' : 'guesses'} left
              </p>
            )}

            {wrongGuesses.length > 0 && (
              <ul className="wrong-list" aria-label="Wrong guesses">
                {wrongGuesses.map((g, i) => <li key={i}>{g}</li>)}
              </ul>
            )}
          </div>
        </div>
      </Room>

      <GameGuide game="bf" />
      <SiteFooter />
    </div>
  );
}
