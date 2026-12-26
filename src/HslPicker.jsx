import { useRef, useCallback } from 'react';

// Creates its own ref internally (rather than accepting one as a parameter)
// so each bar's drag handler stays safe to build during render.
function useBarDrag(toValue, onChange) {
  const ref = useRef(null);
  const handleDown = useCallback((downEvent) => {
    const bar = ref.current;
    if (!bar) return;
    const update = (clientY) => {
      const rect = bar.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      onChange(toValue(ratio));
    };
    update(downEvent.clientY);
    const handleMove = (moveEvent) => update(moveEvent.clientY);
    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  }, [onChange, toValue]);
  return [ref, handleDown];
}

function Bar({ label, top, bottom, value, max, inverted, className, style, onChange }) {
  const [ref, handleDown] = useBarDrag(
    (ratio) => (inverted ? 1 - ratio : ratio) * max, onChange
  );
  const ratio = value / max;

  const handleKeyDown = (e) => {
    const down = e.key === 'ArrowDown' || e.key === 'ArrowLeft';
    const up = e.key === 'ArrowUp' || e.key === 'ArrowRight';
    if (!down && !up) return;
    e.preventDefault();
    // Down always moves the thumb down, whichever way the bar is numbered.
    const step = (down !== Boolean(inverted) ? 1 : -1) * max * 0.01;
    onChange(Math.min(max, Math.max(0, value + step)));
  };

  return (
    <div className="hsl-col">
      <span className="hsl-label">{label}</span>
      <span className="hsl-end">{top}</span>
      <div
        ref={ref}
        className={`hsl-bar ${className}`}
        style={style}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(ratio * 100)}
        onPointerDown={handleDown}
        onKeyDown={handleKeyDown}
      >
        <div className="hsl-thumb" style={{ top: `${(inverted ? 1 - ratio : ratio) * 100}%` }} />
      </div>
      <span className="hsl-end">{bottom}</span>
    </div>
  );
}

// Three vertical bars — Hue, Saturation, Lightness — a full HSL picker.
// A 2-bar (hue + lightness-at-full-saturation) version can't represent a
// muted/pastel color at all, which real item sprites often have.
export default function HslPicker({
  hue, saturation, lightness,
  onHueChange, onSaturationChange, onLightnessChange,
}) {
  return (
    <div className="hsl-picker">
      <Bar label="Hue" top="Red" bottom="Red" className="hsl-hue-bar" value={hue} max={360} onChange={onHueChange} />
      <Bar
        label="Vivid" top="Colorful" bottom="Gray" className="hsl-sat-bar" value={saturation} max={1} inverted
        style={{ background: `linear-gradient(to bottom, hsl(${hue},100%,50%), hsl(${hue},0%,50%))` }}
        onChange={onSaturationChange}
      />
      <Bar label="Light" top="White" bottom="Black" className="hsl-light-bar" value={lightness} max={1} inverted onChange={onLightnessChange} />
    </div>
  );
}
