import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import ITEMS_DATABASE from './itemsData.json';
import { loadColorPuzzle, rgbToHex, hslToRgb, scoreSingleGuess } from './colorExtraction';
import HslPicker from './HslPicker';
import firegif from './assets/fire.webp';
import fireimg from './assets/fireimg.png';
import DailyProgress from './DailyProgress';
import GameGuide from './GameGuide';
import CmIntroModal from './CmIntroModal';
import './ColorMatch.css';

const WIN_THRESHOLD = 70;
// Arbitrary offset so Color Match doesn't land on the same daily item as
// Guess the Item, even though both draw from the same pool.
const DAY_OFFSET = 311;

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

function getItemForDay(dayIndex) {
  const idx = (dayIndex + DAY_OFFSET) % ITEMS_DATABASE.length;
  return ITEMS_DATABASE[idx];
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
    const s = JSON.parse(localStorage.getItem(`colorMatchState_${dateKey}`) || '{}');
    if (s.date === dateKey) return s;
  } catch { /* ignore */ }
  return null;
}

function saveState(dateKey, partial) {
  localStorage.setItem(`colorMatchState_${dateKey}`, JSON.stringify({ ...partial, date: dateKey }));
}

function loadStreak() {
  try { return JSON.parse(localStorage.getItem('colorMatchStreak') || '{}'); }
  catch { return {}; }
}

function scoreLabel(score) {
  if (score >= 90) return 'Certified eye for color. Nearly perfect.';
  if (score >= WIN_THRESHOLD) return 'Solid read on the palette.';
  if (score >= 40) return 'Ballpark, not bullseye.';
  return 'Were you even looking at the item?';
}

const DEFAULT_HUE = 0;
const DEFAULT_SATURATION = 0.5;
const DEFAULT_LIGHTNESS = 0.5;

export default function ColorMatch() {
  const todayKey = getTodayKey();
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const isToday = selectedDateKey === todayKey;
  const item = useMemo(() => getItemForDay(getDayIndex(selectedDateKey)), [selectedDateKey]);
  const earliestKey = useMemo(() => shiftDate(todayKey, -15), [todayKey]);

  const init = loadState(todayKey);
  const [guess, setGuess] = useState(init?.guess ?? null);
  const [submitted, setSubmitted] = useState(init?.submitted ?? false);
  const [finalScore, setFinalScore] = useState(init?.finalScore ?? null);

  // Tagged with its image so a puzzle is never shown against another day's item.
  const [loaded, setLoaded] = useState(null);
  const current = loaded?.image === item.image ? loaded : null;
  const puzzle = current?.puzzle ?? null;
  const extractError = current?.failed ?? false;

  // Until a slider moves, the hidden spot stays gray and can't be submitted.
  const [touched, setTouched] = useState(false);
  const [hue, setHue] = useState(DEFAULT_HUE);
  const [saturation, setSaturation] = useState(DEFAULT_SATURATION);
  const [lightness, setLightness] = useState(DEFAULT_LIGHTNESS);
  const [copied, setCopied] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [countdown, setCountdown] = useState(getTimeUntilMidnightUTC);

  const [streak, setStreak] = useState(() => {
    const stored = loadStreak();
    const { lastPlayedDate, streak: saved = 0 } = stored;
    if (!lastPlayedDate) return 0;
    const yesterday = shiftDate(todayKey, -1);
    return lastPlayedDate === todayKey || lastPlayedDate === yesterday ? saved : 0;
  });

  const canvasRef = useRef(null);
  const confettiRef = useRef(null);
  const endRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const { image } = item;
    loadColorPuzzle(image)
      .then(data => { if (!cancelled) setLoaded({ image, puzzle: data }); })
      .catch(() => { if (!cancelled) setLoaded({ image, failed: true }); });
    return () => { cancelled = true; };
  }, [item]);

  // Switching days resets state in the same batch as the date change itself,
  // so a render never pairs a new day's item with the previous day's result.
  const applyDateState = (dateKey) => {
    const saved = loadState(dateKey);
    setGuess(saved?.guess ?? null);
    setTouched(false);
    setSubmitted(saved?.submitted ?? false);
    setFinalScore(saved?.finalScore ?? null);
    setHue(DEFAULT_HUE);
    setSaturation(DEFAULT_SATURATION);
    setLightness(DEFAULT_LIGHTNESS);
    setShowConfetti(false);
    setCopied(false);
  };

  const goToDate = (dateKey) => {
    applyDateState(dateKey);
    setSelectedDateKey(dateKey);
  };

  const navigateDay = (delta) => {
    const next = shiftDate(selectedDateKey, delta);
    if (next >= earliestKey && next <= todayKey) goToDate(next);
  };

  useEffect(() => {
    saveState(selectedDateKey, { guess, submitted, finalScore });
  }, [guess, submitted, finalScore, selectedDateKey]);

  useEffect(() => {
    const timer = setInterval(() => setCountdown(getTimeUntilMidnightUTC()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!submitted) return;
    setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);
  }, [submitted]);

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

  // The canvas is one pixel per grid cell and scaled up by CSS. The hidden spot
  // is a gray checkerboard until a slider moves, then follows the picker live,
  // then shows its true color once the guess is submitted.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !puzzle) return;
    const { imageData, pixels, crop } = puzzle;
    const frame = new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height);

    if (!submitted) {
      const live = hslToRgb(hue, saturation, lightness);
      for (const p of pixels) {
        const x = p % imageData.width, y = Math.floor(p / imageData.width);
        const shade = ((x >> 1) + (y >> 1)) % 2 ? 150 : 105;
        const { r, g, b } = touched ? live : { r: shade, g: shade, b: shade };
        frame.data.set([r, g, b], p * 4);
      }
    }

    canvas.width = crop.size;
    canvas.height = crop.size;
    canvas.getContext('2d').putImageData(frame, -crop.x, -crop.y);
  }, [puzzle, submitted, touched, hue, saturation, lightness]);

  const guessRgb = hslToRgb(hue, saturation, lightness);
  const guessHex = rgbToHex(guessRgb);

  const pick = (setter) => (value) => { setter(value); setTouched(true); };

  const handleConfirm = () => {
    if (!puzzle || submitted || !touched) return;
    const score = scoreSingleGuess(puzzle.color, guessRgb);
    const won = score >= WIN_THRESHOLD;
    setGuess(guessHex);
    setFinalScore(score);
    setSubmitted(true);
    setShowConfetti(won);

    if (isToday) {
      const stored = loadStreak();
      if (stored.lastPlayedDate !== todayKey) {
        const yesterday = shiftDate(todayKey, -1);
        const base = stored.lastPlayedDate === yesterday ? (stored.streak ?? 0) : 0;
        const newStreak = won ? base + 1 : 0;
        localStorage.setItem('colorMatchStreak', JSON.stringify({ lastPlayedDate: todayKey, streak: newStreak }));
        setStreak(newStreak);
      }
    }
  };

  const handleShare = () => {
    const text = [
      `🎨 Color Match — ${selectedDateKey}`,
      '',
      `${finalScore}% accuracy — ${scoreLabel(finalScore)}`,
      streak > 0 ? `🔥 ${streak} day streak.` : '',
      '',
      'https://isaacarcade.com',
    ].filter(Boolean).join('\n');
    navigator.clipboard.writeText(text)
      .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })
      .catch(() => {});
  };

  return (
    <div className="cm-page">
      <CmIntroModal />
      <canvas ref={confettiRef} className="cm-confetti-canvas" />

      <div className="cm-header">
        <div className="cm-top">
          <Link to="/"><img className="cm-logo" src="/logo.png" alt="Isaac Arcade" /></Link>
          <div className={`cm-streak-top${streak === 0 ? ' cm-streak-zero' : ''}`} title="Daily streak">
            <img className="cm-fire" src={streak > 0 ? firegif : fireimg} alt="fire" />
            <p className="cm-streak-num">{streak}</p>
          </div>
        </div>
        <DailyProgress
          currentPage="cm"
          cmOverride={{ done: submitted, won: finalScore !== null && finalScore >= WIN_THRESHOLD }}
        />
      </div>

      <div className="cm-card-wrapper">
        <div className="cm-card">
          <h1 className="cm-title">Color Match</h1>
          <p className="cm-intro">
            One color is missing from this Isaac item. Move the three bars
            to repaint the gray area from memory. You get one guess, and{' '}
            {WIN_THRESHOLD}% or better wins.
          </p>

          <div className="cm-date-nav">
            <button
              className="cm-date-nav-btn"
              onClick={() => navigateDay(-1)}
              disabled={selectedDateKey <= earliestKey}
            >‹</button>
            <span className="cm-date-label">{isToday ? 'Today' : selectedDateKey}</span>
            <button
              className="cm-date-nav-btn"
              onClick={() => navigateDay(1)}
              disabled={isToday}
            >›</button>
          </div>

          {extractError && (
            <p className="cm-error">This item's image couldn't be read — try another day.</p>
          )}

          {!submitted && <p className="cm-item-name">{item.name}</p>}

          {!extractError && (
            <div className="cm-game-row">
              <div className="cm-image-wrapper">
                <canvas
                  ref={canvasRef}
                  className="cm-item-canvas"
                  role="img"
                  aria-label={submitted ? item.name : `${item.name} with one color hidden`}
                />
              </div>

              {!submitted && puzzle && (
                <div className="cm-picker-panel">
                  <HslPicker
                    hue={hue}
                    saturation={saturation}
                    lightness={lightness}
                    onHueChange={pick(setHue)}
                    onSaturationChange={pick(setSaturation)}
                    onLightnessChange={pick(setLightness)}
                  />
                  <button
                    className="cm-confirm-btn"
                    onClick={handleConfirm}
                    disabled={!touched}
                  >
                    {touched && <span className="cm-confirm-swatch" style={{ background: guessHex }} />}
                    {touched ? 'Lock in color' : 'Move a bar'}
                  </button>
                </div>
              )}

              {!puzzle && !extractError && (
                <div className="cm-picker-panel">
                  <p className="cm-loading-text">Reading sprite…</p>
                </div>
              )}
            </div>
          )}

          {submitted && finalScore !== null && (
            <div className="cm-reveal">
              <p className="cm-score">{finalScore}%</p>
              <p className="cm-score-label">{scoreLabel(finalScore)}</p>

              {puzzle && guess && (
                <div className="cm-compare">
                  <div className="cm-compare-col">
                    <span className="cm-compare-swatch" style={{ background: guess }} />
                    <span className="cm-compare-label">Your guess</span>
                  </div>
                  <div className="cm-compare-col">
                    <span className="cm-compare-swatch" style={{ background: rgbToHex(puzzle.color) }} />
                    <span className="cm-compare-label">Actual color</span>
                  </div>
                </div>
              )}

              <p className="cm-item-name">{item.name}</p>

              {isToday && (
                <p className="cm-countdown">
                  Next item in <strong>{countdown}</strong>
                </p>
              )}

              <button ref={endRef} className="cm-share-btn" onClick={handleShare}>
                {copied ? '✅ Copied!' : '📋 Share Result'}
              </button>

              {isToday && (
                <button className="cm-prev-btn" onClick={() => navigateDay(-1)}>
                  ‹ Play Previous Days
                </button>
              )}

              <p className="cm-also-play">
                Also try <Link className="cm-also-link" to="/guess-the-item">Guess The Item</Link>
                {' '}and <Link className="cm-also-link" to="/boss-finder">Boss Finder</Link>
              </p>
            </div>
          )}

          {!isToday && !submitted && (
            <button className="cm-prev-btn" onClick={() => goToDate(todayKey)}>
              ▶ Play Today
            </button>
          )}
        </div>
      </div>

      <GameGuide game="cm" />

      <div className="cm-buttons-container">
        <div className="cm-footer-links">
          <Link className="cm-footer-link" to="/about">About</Link>
          <Link className="cm-footer-link" to="/privacy">Privacy Policy</Link>
        </div>
        <a href="https://ko-fi.com/E1E81M8I3S" target="_blank" rel="noopener noreferrer">
          <img className="cm-kofi" src="https://storage.ko-fi.com/cdn/kofi5.png?v=6" border="0" alt="Buy Me a Coffee at ko-fi.com" />
        </a>
      </div>
    </div>
  );
}
