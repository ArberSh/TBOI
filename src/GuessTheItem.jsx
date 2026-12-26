import { useState, useMemo, useEffect, useRef, useCallback} from 'react';
import "./GuessTheItem.css";
import ITEMS_DATABASE from "./itemsData.json";
import { supabase } from './supabase';
import { DateNav, Pedestal, Room, SiteFooter, SiteHeader } from './Room';
import GameGuide from './GameGuide';
import HelpButton from './HelpButton';
import GtiIntroModal from './GtiIntroModal';

const PIXEL_STEPS = [4, 8, 12, 16, 24, 32, 64];

const CONFETTI_COLORS = [
  '#f0b840', '#5ddb6a', '#e05c5c', '#60c8f0', '#c86af0',
  '#f07840', '#f0e040', '#40f0c8', '#f040a0'
];

function getTimeUntilMidnightUTC() {
  const now = new Date();
  const midnight = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1
  ));
  const diff = midnight - now;
  const h = String(Math.floor(diff / 1000 / 60 / 60)).padStart(2, '0');
  const m = String(Math.floor((diff / 1000 / 60) % 60)).padStart(2, '0');
  const s = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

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

function getTodayKey() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
}

function getDayIndex(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const startDate = Date.UTC(2024, 0, 1);
  return Math.floor((target - startDate) / (1000 * 60 * 60 * 24));
}

function getItemForDay(dayIndex) {
  const todayIdx = dayIndex % ITEMS_DATABASE.length;
  const yesterdayIdx = (dayIndex - 1 + ITEMS_DATABASE.length) % ITEMS_DATABASE.length;
  if (ITEMS_DATABASE[todayIdx].name === ITEMS_DATABASE[yesterdayIdx].name) {
    return ITEMS_DATABASE[(todayIdx + 1) % ITEMS_DATABASE.length];
  }
  return ITEMS_DATABASE[todayIdx];
}

function loadGameState(dateKey) {
  const perDateKey = `tboiGameState_${dateKey}`;
  const perDate = JSON.parse(localStorage.getItem(perDateKey) || '{}');
  if (perDate.date === dateKey) return perDate;
  // migrate legacy key for today
  const legacy = JSON.parse(localStorage.getItem('tboiGameState') || '{}');
  if (legacy.date === dateKey) {
    localStorage.setItem(perDateKey, JSON.stringify(legacy));
    return legacy;
  }
  return null;
}


function GuessTheItem() {

  const [todayKey, setTodayKey] = useState(getTodayKey);
  const [selectedDateKey, setSelectedDateKey] = useState(getTodayKey);

  const [userGuess, setUserGuess] = useState("");
  const [hasGuessedCorrectly, setHasGuessedCorrectly] = useState(() => loadGameState(getTodayKey())?.hasGuessedCorrectly ?? false);
  const [stepIndex, setStepIndex] = useState(() => loadGameState(getTodayKey())?.stepIndex ?? 0);
  const [wrongGuesses, setWrongGuesses] = useState(() => loadGameState(getTodayKey())?.wrongGuesses ?? []);
  const [hintRevealed, setHintRevealed] = useState(() => loadGameState(getTodayKey())?.hintRevealed ?? false);
  const [hardMode, setHardMode] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [shake, setShake] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [streak, setStreak] = useState(() => {
    const stored = JSON.parse(localStorage.getItem('tboiStreak') || '{}');
    const { lastPlayedDate, streak: saved = 0 } = stored;
    if (lastPlayedDate === todayKey) return saved;
    // ✅ use getTodayKey logic inline here instead of now/pad
    const yesterday = new Date();
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const pad = n => String(n).padStart(2, '0');
    const yesterdayKey = `${yesterday.getUTCFullYear()}-${pad(yesterday.getUTCMonth() + 1)}-${pad(yesterday.getUTCDate())}`;
    return lastPlayedDate === yesterdayKey ? saved : 0;
  });

  const [playedToday, setPlayedToday] = useState(() => {
    const stored = JSON.parse(localStorage.getItem('tboiStreak') || '{}');
    return stored.lastPlayedDate === todayKey;
  });
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(getTimeUntilMidnightUTC());
  const [guessStats, setGuessStats] = useState({ wins: 0, total: 0 }); // ✅ moved inside component

  const canvasRef = useRef(null);
  const confettiRef = useRef(null);
  const inputRef = useRef(null);
  const rafRef = useRef(null);
  const suggestionsRef = useRef(null);
  const endRef = useRef(null);

  const saveStreak = (currentStreak, alreadyPlayed, won = true) => {
    if (alreadyPlayed) return;
    const newStreak = won ? currentStreak + 1 : 0;
    localStorage.setItem('tboiStreak', JSON.stringify({ lastPlayedDate: todayKey, streak: newStreak }));
    setStreak(newStreak);
    setPlayedToday(true);
  };

  const suggestions = useMemo(() => {
    if (!userGuess.trim()) return [];
    const lower = userGuess.trim().toLowerCase();
    const guessed = new Set(wrongGuesses.map(g => g.toLowerCase()));
    const available = ITEMS_DATABASE.filter(item =>
      item.name.toLowerCase().includes(lower) &&
      !guessed.has(item.name.toLowerCase())
    );
    const startsWith = available.filter(item =>
      item.name.toLowerCase().startsWith(lower)
    );
    const rest = available.filter(item =>
      !item.name.toLowerCase().startsWith(lower)
    );
    return [...startsWith, ...rest].slice(0, 7);
  }, [userGuess, wrongGuesses]);

  const dailyItem = useMemo(() => {
    return getItemForDay(getDayIndex(selectedDateKey));
  }, [selectedDateKey]);

  const isToday = selectedDateKey === todayKey;

  const earliestKey = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d - 15));
    const pad = n => String(n).padStart(2, '0');
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
  }, [todayKey]);

  // Applies saved state for a date in the same batch as the date switch itself,
  // so a render never pairs a new day's item with a stale guessed/game-over flag
  // (that mismatch is what caused the full image to flash for a frame on day change).
  const applyDateState = (dateKey) => {
    const saved = loadGameState(dateKey);
    if (saved) {
      setHasGuessedCorrectly(saved.hasGuessedCorrectly ?? false);
      setStepIndex(saved.stepIndex ?? 0);
      setWrongGuesses(saved.wrongGuesses ?? []);
      setHintRevealed(saved.hintRevealed ?? false);
    } else {
      setHasGuessedCorrectly(false);
      setStepIndex(0);
      setWrongGuesses([]);
      setHintRevealed(false);
    }
    setShowConfetti(false);
    setUserGuess("");
    setHighlightedIndex(-1);
  };

  const goToDate = (dateKey) => {
    applyDateState(dateKey);
    setSelectedDateKey(dateKey);
  };

  const navigateDay = (delta) => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + delta));
    const pad = n => String(n).padStart(2, '0');
    const nextKey = `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
    if (nextKey >= earliestKey && nextKey <= todayKey) goToDate(nextKey);
  };

  const currentPixelSize = PIXEL_STEPS[stepIndex];
  const gameOver = wrongGuesses.length >= PIXEL_STEPS.length - 1 && !hasGuessedCorrectly;
  const [canvasSize, setCanvasSize] = useState(0);

  // Item image rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !dailyItem) return;

    let cancelled = false;

    const img = new Image();
    img.src = dailyItem.image;
    img.onload = () => {
      if (cancelled) return;
      const ctx = canvas.getContext('2d');
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      if (hasGuessedCorrectly || gameOver) {
        const off = document.createElement('canvas');
        off.width = 64; off.height = 64;
        const offCtx = off.getContext('2d');
        offCtx.imageSmoothingEnabled = false;
        offCtx.drawImage(img, 0, 0, 64, 64);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, 64, 64, 0, 0, W, H);
      } else {
        // Normalize to 64×64 with smoothing first — makes downsampling deterministic
        // across browsers/GPUs (averaged pixels, not arbitrary nearest-neighbor samples).
        const base = document.createElement('canvas');
        base.width = 64; base.height = 64;
        const baseCtx = base.getContext('2d');
        baseCtx.imageSmoothingEnabled = true;
        baseCtx.drawImage(img, 0, 0, 64, 64);

        const res = currentPixelSize;
        const off = document.createElement('canvas');
        off.width = res; off.height = res;
        const offCtx = off.getContext('2d');
        offCtx.imageSmoothingEnabled = true;
        offCtx.drawImage(base, 0, 0, 64, 64, 0, 0, res, res);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, res, res, 0, 0, W, H);
      }
    };

    return () => { cancelled = true; };
  }, [dailyItem, stepIndex, hasGuessedCorrectly, gameOver, currentPixelSize, canvasSize]);

  useEffect(() => {
    const checkDate = () => {
      const newKey = getTodayKey();
      setTodayKey(prev => (prev !== newKey ? newKey : prev));
    };

    const interval = setInterval(checkDate, 30_000);
    document.addEventListener('visibilitychange', checkDate);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', checkDate);
    };
  }, []);

// When the calendar day rolls over, jump to the new today.
// applyDateState runs in the same effect so the item and its guessed/game-over
// state always update together in one render — never a stale combination.
useEffect(() => {
  applyDateState(todayKey);
  setSelectedDateKey(todayKey);
}, [todayKey]);

  // Persist game state per date
  useEffect(() => {
    localStorage.setItem(`tboiGameState_${selectedDateKey}`, JSON.stringify({
      date: selectedDateKey,
      hasGuessedCorrectly,
      stepIndex,
      wrongGuesses,
      hintRevealed,
    }));
  }, [hasGuessedCorrectly, stepIndex, wrongGuesses, hintRevealed, selectedDateKey]);

  useEffect(() => {
    if (!hasGuessedCorrectly && !gameOver) return;
    setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  }, [hasGuessedCorrectly, gameOver]);

  // Confetti animation (only on a fresh win, not when loading an already-won archive)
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
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.rotV;
        p.vy += 0.12;
        p.alpha -= 0.007;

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
      if (particles.length > 0) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, W, H);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [showConfetti]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      const size = Math.round(canvas.offsetWidth * dpr);
      if (size > 0 && canvas.width !== size) {
        canvas.width = size;
        canvas.height = size;
        setCanvasSize(size);
      }
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(getTimeUntilMidnightUTC());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Record that this player started today's game (only for today, not archive)
  useEffect(() => {
    if (!isToday) return;
    const existingState = loadGameState(todayKey);
    const alreadyDone = existingState?.hasGuessedCorrectly ||
      (existingState?.wrongGuesses?.length >= PIXEL_STEPS.length - 1);
    if (alreadyDone) return;

    const session = JSON.parse(localStorage.getItem('tboiSession') || '{}');
    if (session.date === todayKey) return;

    (async () => {
      const { data } = await supabase.from('daily_guesses').insert({
        item_name: dailyItem.name,
        date: todayKey,
        result: 'started',
      }).select('id').single();
      if (data?.id) {
        localStorage.setItem('tboiSession', JSON.stringify({ date: todayKey, rowId: data.id }));
      }
    })();
  }, [isToday, todayKey, dailyItem]);

  // Fetch today's guess stats from Supabase
  
    const fetchStats = useCallback(async () => {
  const { count: wins } = await supabase
    .from('daily_guesses')
    .select('*', { count: 'exact', head: true })
    .eq('date', selectedDateKey)
    .eq('result', 'win');

  const { count: tried } = await supabase
    .from('daily_guesses')
    .select('*', { count: 'exact', head: true })
    .eq('date', selectedDateKey)
    .in('result', ['win', 'loss']);

  setGuessStats({ wins: wins || 0, total: tried || 0 });
}, [selectedDateKey]);

useEffect(() => {
  fetchStats();
}, [hasGuessedCorrectly, stepIndex, fetchStats]);

    

  const handleCheckGuess = async (overrideName) => {
    const trimmed = (overrideName ?? userGuess).trim();
    if (!trimmed) return;

    const exists = ITEMS_DATABASE.some(
      item => item.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }

    const attemptsMade = stepIndex + 1;

    if (trimmed.toLowerCase() === dailyItem.name.toLowerCase()) {
      setHasGuessedCorrectly(true);
      setShowConfetti(true);
      if (isToday) {
        saveStreak(streak, playedToday, true);
        // A Supabase/network hiccup here must never block the local win
        // state or the cleanup below — it's just best-effort stat tracking.
        try {
          const session = JSON.parse(localStorage.getItem('tboiSession') || '{}');
          if (session.date === todayKey && session.rowId) {
            await supabase.from('daily_guesses').update({ result: 'win', attempts: attemptsMade }).eq('id', session.rowId);
          } else {
            await supabase.from('daily_guesses').insert({ item_name: dailyItem.name, date: todayKey, result: 'win', attempts: attemptsMade });
          }
          await new Promise(r => setTimeout(r, 300));
          await fetchStats();
        } catch {
          // best-effort only
        }
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'game_completed', { result: 'win', attempts: attemptsMade });
        }
      }
    } else {
      setWrongGuesses(prev => [...prev, trimmed]);
      setShake(true);
      setTimeout(() => setShake(false), 500);

      if (stepIndex < PIXEL_STEPS.length - 1) {
        const nextIndex = stepIndex + 1;
        setStepIndex(nextIndex);

        if (nextIndex === PIXEL_STEPS.length - 1) {
          if (isToday) {
            saveStreak(streak, playedToday, false);
            try {
              const session = JSON.parse(localStorage.getItem('tboiSession') || '{}');
              if (session.date === todayKey && session.rowId) {
                await supabase.from('daily_guesses').update({ result: 'loss', attempts: PIXEL_STEPS.length }).eq('id', session.rowId);
              } else {
                await supabase.from('daily_guesses').insert({ item_name: dailyItem.name, date: todayKey, result: 'loss', attempts: PIXEL_STEPS.length });
              }
              await new Promise(r => setTimeout(r, 300));
              await fetchStats();
            } catch {
              // best-effort only
            }
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'game_completed', { result: 'loss', attempts: PIXEL_STEPS.length });
            }
          }
        }
      }
    }

    setUserGuess("");
    setHighlightedIndex(-1);
    inputRef.current?.focus({ preventScroll: true });
  };

  

  const handleKeyDown = (e) => {
    if (suggestions.length === 0) {
      if (e.key === 'Enter') handleCheckGuess();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      const typed = userGuess.trim().toLowerCase();
      setUserGuess("");
      if (highlightedIndex >= 0) {
        handleCheckGuess(suggestions[highlightedIndex].name);
        setHighlightedIndex(-1);
      } else {
        // Some item names are exact prefixes of others (e.g. "D1" vs
        // "D10"/"D100"), so suggestions[0] isn't always what was typed —
        // prefer an exact match over the dropdown's first entry.
        const exactMatch = suggestions.find(item => item.name.toLowerCase() === typed);
        if (exactMatch) {
          handleCheckGuess(exactMatch.name);
        } else if (suggestions.length > 0) {
          handleCheckGuess(suggestions[0].name);
        } else {
          handleCheckGuess();
        }
      }
    } else if (e.key === 'Escape') {
      setHighlightedIndex(-1);
      setUserGuess("");
    }
  };

  const attemptsLeft = PIXEL_STEPS.length - 1 - stepIndex;

  const handleShare = () => {
  const totalAttempts = wrongGuesses.length + (hasGuessedCorrectly ? 1 : 0);
  const maxAttempts = PIXEL_STEPS.length - 1;

  const grid = wrongGuesses.map(() => '🟥').concat(hasGuessedCorrectly ? ['🟩'] : []).join(' ');

  const streakLine = streak > 1
    ? `🔥 ${streak} days in a row. touch grass.`
    : streak === 1
    ? `day 1. don't get excited.`
    : `💀 streak: DEAD. embarrassing.`;

  const hardTag = hardMode ? ` [BLACK & WHITE — certified nerd 🧠]` : ``;

  const resultLine = hasGuessedCorrectly
    ? totalAttempts === 1
      ? `1/${maxAttempts-1} — recognized it fully pixelated. actual isaac nerd.${hardTag}`
      : totalAttempts === 2
      ? `2/${maxAttempts-1} — needed one hint. respectable i guess.${hardTag}`
      : totalAttempts <= 4
      ? `${totalAttempts}/${maxAttempts} — needed it half unblurred. casual detected.${hardTag}`
      : `${totalAttempts}/${maxAttempts} — waited until it was basically a photo. embarrassing.${hardTag}`
   : `X/${maxAttempts} — fully revealed and still clueless. do you even play this game?${hardTag}`;

  const text = [
    `🎮 Guess the TBOI Item — Daily Challenge`,
    ``,
    resultLine,
    streakLine,
    ``,
    grid,
    ``,
    `think you can do better? doubt it.`,
    `https://isaacarcade.com/`,
  ].join('\n');

  navigator.clipboard.writeText(text)
    .then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    })
    .catch(() => {});

  };

  const finished = hasGuessedCorrectly || gameOver;

  return (
    <div className="page">
      <GtiIntroModal />
      <canvas ref={confettiRef} className="confetti" />
      <SiteHeader
        currentPage="gti"
        current={{ done: finished, won: hasGuessedCorrectly }}
        streak={streak}
      />

      <Room>
        <div className="game-head">
          <div className="game-title">
            <h1 className="title">Guess the Item</h1>
            <HelpButton game="gti" title="Guess the Item" />
          </div>
          <DateNav
            dateKey={selectedDateKey}
            isToday={isToday}
            isEarliest={selectedDateKey <= earliestKey}
            onMove={navigateDay}
            onToday={() => goToDate(todayKey)}
          />
        </div>
        <p className="lead">
          One Binding of Isaac item, heavily pixelated. Each wrong guess
          sharpens the picture a little more.
        </p>

        <div className="game">
          <Pedestal lit className={shake ? 'shake' : ''}>
            <canvas
              ref={canvasRef}
              className={hardMode && !finished ? 'gti-canvas--gray' : ''}
              role="img"
              aria-label={finished ? dailyItem.name : 'Pixelated item'}
            />
          </Pedestal>

          <div className="panel">
            {finished ? (
              <>
                <p className={hasGuessedCorrectly ? 'won' : 'lost'}>
                  {hasGuessedCorrectly ? 'Correct! It is' : 'Out of guesses. It was'}
                </p>
                <p className="answer">{dailyItem.name}</p>
                {guessStats.total > 0 && (
                  <p>{`${Math.round((guessStats.wins / guessStats.total) * 100)}% of ${guessStats.total} players solved ${isToday ? "today's" : "that day's"} item.`}</p>
                )}
                {isToday && <p>Next item in <strong>{countdown}</strong></p>}
                <div className="btn-row">
                  <button ref={endRef} className="btn" onClick={handleShare}>
                    {copied ? 'Copied' : 'Copy result'}
                  </button>
                  <button className="btn btn--quiet" onClick={() => navigateDay(-1)} disabled={selectedDateKey <= earliestKey}>
                    Previous day
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="gti-tries">
                  <span className="gti-pips" aria-hidden="true">
                    {PIXEL_STEPS.slice(1).map((px, i) => (
                      <span key={px} className={i < stepIndex ? 'gti-pip gti-pip--used' : 'gti-pip'} />
                    ))}
                  </span>
                  <span>{attemptsLeft} {attemptsLeft === 1 ? 'guess' : 'guesses'} left</span>
                </div>

                <div className="field">
                  <input
                    ref={inputRef}
                    type="text"
                    value={userGuess}
                    onChange={(e) => { setUserGuess(e.target.value); setHighlightedIndex(-1); }}
                    onKeyDown={handleKeyDown}
                    placeholder="Type an item name"
                    aria-label="Item name"
                    autoComplete="off"
                  />
                  <button onClick={() => handleCheckGuess()} className="btn">Guess</button>
                  {suggestions.length > 0 && (
                    <ul className="options" ref={suggestionsRef}>
                      {suggestions.map((item, i) => (
                        <li
                          key={item.id}
                          className={`option${i === highlightedIndex ? ' option--on' : ''}`}
                          onMouseDown={() => handleCheckGuess(item.name)}
                          onMouseEnter={() => setHighlightedIndex(i)}
                        >
                          <img src={item.image} alt="" className="gti-option-img" />
                          {item.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {hintRevealed ? (
                  <dl className="gti-facts">
                    {dailyItem.difficulty && <div><dt>Difficulty</dt><dd>{dailyItem.difficulty}</dd></div>}
                    <div><dt>Type</dt><dd>{dailyItem.type}</dd></div>
                    {dailyItem.quality !== undefined && <div><dt>Quality</dt><dd>{dailyItem.quality} of 4</dd></div>}
                    <div><dt>Unlock needed</dt><dd>{dailyItem.unlockable ? 'Yes' : 'No'}</dd></div>
                  </dl>
                ) : (
                  <button className="btn btn--quiet" onClick={() => setHintRevealed(true)}>Show hint</button>
                )}

                <label className="gti-hard">
                  <input type="checkbox" checked={hardMode} onChange={() => setHardMode(v => !v)} />
                  Hard mode: hide the colors
                </label>
              </>
            )}

            {wrongGuesses.length > 0 && (
              <ul className="wrong-list" aria-label="Wrong guesses">
                {wrongGuesses.map((g, i) => <li key={i}>{g}</li>)}
              </ul>
            )}
          </div>
        </div>
      </Room>

      <GameGuide game="gti" />
      <SiteFooter />
    </div>
  );
}

export default GuessTheItem;
