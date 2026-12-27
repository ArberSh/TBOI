import { useState } from 'react';

// Phones open their own share menu. Everything else copies the text.
export default function ShareButton({ ref, getText }) {
  const [status, setStatus] = useState(null);

  const flash = (text) => {
    setStatus(text);
    setTimeout(() => setStatus(null), 2000);
  };

  const handleClick = async () => {
    const text = getText();
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return; // the player closed the menu
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      flash('Copied');
    } catch {
      flash('Could not copy');
    }
  };

  return (
    <button ref={ref} className="btn" onClick={handleClick}>
      {status ?? 'Share result'}
    </button>
  );
}
