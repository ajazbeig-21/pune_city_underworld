import { Moon, Sun } from 'lucide-react';
import { audio } from '../../game/audio';
import { useGame } from '../../game/store';
import type { ThemeName } from '../../game/themes';

interface ThemeToggleProps {
  /** 'pill' = Day / Night segmented control, 'icon' = compact HUD button. */
  variant?: 'pill' | 'icon';
  className?: string;
}

/**
 * Day / Night theme switch. The choice is remembered in localStorage and can
 * also be flipped at any time with the T key.
 */
const ThemeToggle = ({ variant = 'pill', className = '' }: ThemeToggleProps) => {
  const theme = useGame((s) => s.theme);
  const setTheme = useGame((s) => s.setTheme);
  const toggleTheme = useGame((s) => s.toggleTheme);

  const pick = (next: ThemeName) => {
    if (next === theme) return;
    audio.play('click');
    setTheme(next);
  };

  if (variant === 'icon') {
    const night = theme === 'night';
    return (
      <button
        type="button"
        className={`icon-btn pointer-events-auto ${night ? '!text-[#aeb8ff]' : '!border-[#ffd23f]/40 !text-[#ffe07a]'} ${className}`}
        aria-label={`Switch to ${night ? 'day' : 'night'} theme`}
        title={`Switch to ${night ? 'day' : 'night'} theme (T)`}
        onClick={() => {
          audio.play('click');
          toggleTheme();
        }}
      >
        {night ? <Moon size={14} /> : <Sun size={14} />}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Day or night theme"
      className={`pointer-events-auto inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-black/35 p-1 backdrop-blur-md ${className}`}
    >
      <button
        type="button"
        aria-pressed={theme === 'day'}
        title="Switch to day theme (T)"
        onClick={() => pick('day')}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] transition-all duration-200 ${
          theme === 'day'
            ? 'bg-gradient-to-r from-[#ffd23f] via-[#ffb52f] to-[#ff9a2f] text-[#170d20] shadow-[0_0_20px_rgba(255,190,70,0.4)]'
            : 'text-white/55 hover:bg-white/5 hover:text-white'
        }`}
      >
        <Sun size={13} />
        Day
      </button>
      <button
        type="button"
        aria-pressed={theme === 'night'}
        title="Switch to night theme (T)"
        onClick={() => pick('night')}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] transition-all duration-200 ${
          theme === 'night'
            ? 'bg-gradient-to-r from-[#3b2a8c] via-[#5b3fc4] to-[#8a5cf6] text-white shadow-[0_0_20px_rgba(120,90,255,0.45)]'
            : 'text-white/55 hover:bg-white/5 hover:text-white'
        }`}
      >
        <Moon size={13} />
        Night
      </button>
    </div>
  );
};

export default ThemeToggle;
