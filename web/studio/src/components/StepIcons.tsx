import type { StepIconType } from '../types/munde';

interface StepIconProps {
  icon: StepIconType;
  size?: number;
  className?: string;
}

/**
 * Hand-drawn style warm SVG icons for all 9 Munde AI solution steps.
 */
export function StepIcon({ icon, size = 36, className }: StepIconProps) {
  const strokeTeal = '#0F524E';
  const strokeCoral = '#D95D48';
  const fillSoft = '#E3F2F0';

  switch (icon) {
    case 'measure_bp':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          {/* BP arm cuff */}
          <rect x="7" y="13" width="16" height="22" rx="4" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.4" />
          <line x1="7" y1="20" x2="23" y2="20" stroke={strokeTeal} strokeWidth="1.8" strokeDasharray="3 2" />
          <path d="M23 24 C29 24 29 34 34 34" stroke={strokeTeal} strokeWidth="2.2" strokeLinecap="round" />
          {/* Dial gauge */}
          <circle cx="35" cy="18" r="8" fill="#FFFFFF" stroke={strokeTeal} strokeWidth="2.4" />
          <path d="M35 18 L39 14" stroke={strokeCoral} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="35" cy="18" r="1.8" fill={strokeCoral} />
          {/* Squeeze bulb */}
          <ellipse cx="36" cy="35" rx="4.5" ry="5.5" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.2" />
        </svg>
      );

    case 'less_salt':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          {/* Salt shaker */}
          <path d="M16 18 L32 18 L35 37 C35 39 33.5 40 31.5 40 L16.5 40 C14.5 40 13 39 13 37 Z" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M17 18 C17 13 20 10 24 10 C28 10 31 13 31 18" fill="#FFFFFF" stroke={strokeTeal} strokeWidth="2.4" />
          <circle cx="22" cy="14" r="1" fill={strokeTeal} />
          <circle cx="26" cy="14" r="1" fill={strokeTeal} />
          <circle cx="24" cy="29" r="1.4" fill={strokeTeal} />
          <circle cx="20" cy="33" r="1.4" fill={strokeTeal} />
          <circle cx="28" cy="33" r="1.4" fill={strokeTeal} />
          {/* Gentle coral slash */}
          <line x1="10" y1="38" x2="38" y2="10" stroke={strokeCoral} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'water':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          <path d="M13 10 L35 10 L32 39 C31.8 40.6 30.5 41.5 29 41.5 L19 41.5 C17.5 41.5 16.2 40.6 16 39 Z" fill="#FFFFFF" stroke={strokeTeal} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M15 22 C18 20 21 24 24 22 C27 20 30 24 33 22 L31.6 38.5 C31.4 39.5 30.6 40 29.5 40 L18.5 40 C17.4 40 16.6 39.5 16.4 38.5 Z" fill={fillSoft} stroke={strokeTeal} strokeWidth="1.8" />
          <path d="M24 6 C24 6 20 11 20 13.5 C20 15.7 21.8 17.5 24 17.5 C26.2 17.5 28 15.7 28 13.5 C28 11 24 6 24 6 Z" fill={strokeTeal} opacity="0.25" />
        </svg>
      );

    case 'walk':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          <circle cx="26" cy="10" r="4" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.4" />
          <path d="M24 16 L21 27 L15 39" stroke={strokeTeal} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 25 L29 30 L32 39" stroke={strokeTeal} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 21 L23 18 L31 22" stroke={strokeTeal} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 41 L38 41" stroke={strokeCoral} strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
        </svg>
      );

    case 'raise_leg':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          {/* Cushion/pillow */}
          <rect x="26" y="29" width="15" height="9" rx="4.5" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.2" />
          {/* Resting person with elevated leg */}
          <circle cx="11" cy="24" r="3.5" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.2" />
          <path d="M11 38 L22 38" stroke={strokeTeal} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 31 L22 33 L37 25" stroke={strokeTeal} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Gentle upward arrow */}
          <path d="M34 19 L34 11 M30 14 L34 10 L38 14" stroke={strokeCoral} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'rest':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          <path d="M12 12 L15 30 L36 30" stroke={strokeTeal} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 30 L13 40 M34 30 L36 40" stroke={strokeTeal} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="20" cy="16" r="3.8" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.2" />
          <path d="M19 21 L23 27 L34 27" stroke={strokeCoral} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'sleep':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          <path d="M29 10 C21 11 16 17 16 24 C16 32 22 38 30 38 C34 38 37 36.5 39 34 C32 34 26 28.5 26 21 C26 16.5 27.3 12.8 29 10 Z" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M11 14 L16 14 L11 20 L16 20" stroke={strokeCoral} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 8 L23 8 L19 12 L23 12" stroke={strokeCoral} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'food':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          <path d="M9 24 L39 24 C39 33 32.5 39 24 39 C15.5 39 9 33 9 24 Z" fill={fillSoft} stroke={strokeTeal} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M15 24 C16 18 20 15 24 15 C28 15 32 18 33 24" stroke={strokeTeal} strokeWidth="2.2" />
          <path d="M24 15 C24 11 27 9 30 9 C30 12 28 15 24 15 Z" fill={strokeCoral} opacity="0.85" />
          <line x1="18" y1="39" x2="30" y2="39" stroke={strokeTeal} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'doctor':
    default:
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} aria-hidden="true">
          {/* Stethoscope */}
          <path d="M14 10 L14 21 C14 27 18.5 31 24 31 C29.5 31 34 27 34 21 L34 10" stroke={strokeTeal} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="14" cy="10" r="2.2" fill={strokeTeal} />
          <circle cx="34" cy="10" r="2.2" fill={strokeTeal} />
          <path d="M24 31 L24 36 C24 39 27 41 30.5 41 C34 41 37 39 37 35.5 L37 30" stroke={strokeTeal} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="37" cy="27" r="4.5" fill={fillSoft} stroke={strokeCoral} strokeWidth="2.5" />
          <circle cx="37" cy="27" r="1.5" fill={strokeCoral} />
        </svg>
      );
  }
}
