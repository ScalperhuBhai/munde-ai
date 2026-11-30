import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {labelRegion} from '../../src/lib/body-labels';
import type { BodyRegion, EffectType, FocusZone, VitalReading } from '../../src/types/munde';
import { FONT_FAMILY, MUNDE_COLORS } from '../theme/styles';

interface BodyCanvasRNProps {
  lang?: string;
  regions: BodyRegion[];
  focus: FocusZone;
  effect: EffectType | null;
  effectLevel: 1 | 2 | 3;
  reading: VitalReading | null;
  askBodyTap: boolean;
  askBodyTapCaption: string;
  isSpeaking: boolean;
  isListening: boolean;
  onRegionTap: (region: BodyRegion) => void;
}

interface RegionCoord {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  label: string;
}

const REGION_COORDS: Record<Exclude<BodyRegion, 'whole_body' | 'arteries'>, RegionCoord> = {
  head: { cx: 150, cy: 50, rx: 22, ry: 27, label: 'Head' },
  eyes: { cx: 150, cy: 48, rx: 16, ry: 7, label: 'Eyes' },
  throat: { cx: 150, cy: 90, rx: 13, ry: 11, label: 'Throat' },
  chest: { cx: 150, cy: 142, rx: 38, ry: 26, label: 'Chest' },
  heart: { cx: 160, cy: 144, rx: 14, ry: 15, label: 'Heart' },
  lungs: { cx: 150, cy: 144, rx: 34, ry: 23, label: 'Lungs' },
  stomach: { cx: 150, cy: 198, rx: 30, ry: 24, label: 'Stomach' },
  back: { cx: 150, cy: 184, rx: 32, ry: 30, label: 'Back' },
  left_shoulder: { cx: 201, cy: 118, rx: 16, ry: 15, label: 'Left shoulder' },
  right_shoulder: { cx: 99, cy: 118, rx: 16, ry: 15, label: 'Right shoulder' },
  left_arm: { cx: 220, cy: 184, rx: 14, ry: 38, label: 'Left arm' },
  right_arm: { cx: 80, cy: 184, rx: 14, ry: 38, label: 'Right arm' },
  left_hand: { cx: 237, cy: 258, rx: 13, ry: 16, label: 'Left hand' },
  right_hand: { cx: 63, cy: 258, rx: 13, ry: 16, label: 'Right hand' },
  hips: { cx: 150, cy: 244, rx: 40, ry: 20, label: 'Hips' },
  left_thigh: { cx: 175, cy: 298, rx: 19, ry: 36, label: 'Left thigh' },
  right_thigh: { cx: 125, cy: 298, rx: 19, ry: 36, label: 'Right thigh' },
  left_knee: { cx: 176, cy: 346, rx: 16, ry: 16, label: 'Left knee' },
  right_knee: { cx: 124, cy: 346, rx: 16, ry: 16, label: 'Right knee' },
  left_calf: { cx: 177, cy: 396, rx: 16, ry: 32, label: 'Left leg' },
  right_calf: { cx: 123, cy: 396, rx: 16, ry: 32, label: 'Right leg' },
  left_foot: { cx: 180, cy: 452, rx: 16, ry: 12, label: 'Left foot' },
  right_foot: { cx: 120, cy: 452, rx: 16, ry: 12, label: 'Right foot' },
};

const FOCUS_TRANSFORMS: Record<FocusZone, string> = {
  full: 'translate(0px, 0px) scale(1)',
  head: 'translate(0px, 78px) scale(1.42)',
  chest: 'translate(0px, 48px) scale(1.36)',
  heart_arteries: 'translate(0px, 28px) scale(1.22)',
  abdomen: 'translate(0px, 14px) scale(1.32)',
  left_leg: 'translate(-24px, -96px) scale(1.46)',
  right_leg: 'translate(24px, -96px) scale(1.46)',
  legs: 'translate(0px, -86px) scale(1.36)',
  arms: 'translate(0px, 18px) scale(1.18)',
};

const EFFECT_COLORS: Record<EffectType, { primary: string; soft: string; glow: string }> = {
  pain: { primary: '#D24E37', soft: 'rgba(210, 78, 55, 0.22)', glow: 'rgba(210, 78, 55, 0.48)' },
  pressure: { primary: '#D24E37', soft: 'rgba(210, 78, 55, 0.22)', glow: 'rgba(210, 78, 55, 0.50)' },
  flow: { primary: '#12695F', soft: 'rgba(18, 105, 95, 0.22)', glow: 'rgba(18, 105, 95, 0.45)' },
  inflammation: { primary: '#DF643E', soft: 'rgba(223, 100, 62, 0.26)', glow: 'rgba(223, 100, 62, 0.50)' },
  nerve: { primary: '#D97706', soft: 'rgba(217, 119, 6, 0.24)', glow: 'rgba(217, 119, 6, 0.48)' },
  fever: { primary: '#D24E37', soft: 'rgba(210, 78, 55, 0.26)', glow: 'rgba(210, 78, 55, 0.52)' },
  sugar: { primary: '#C27803', soft: 'rgba(194, 120, 3, 0.22)', glow: 'rgba(194, 120, 3, 0.44)' },
  acid: { primary: '#D96B27', soft: 'rgba(217, 107, 39, 0.24)', glow: 'rgba(217, 107, 39, 0.48)' },
  breath: { primary: '#12695F', soft: 'rgba(18, 105, 95, 0.24)', glow: 'rgba(18, 105, 95, 0.46)' },
};

const TAPPABLE_REGIONS: Array<Exclude<BodyRegion, 'whole_body' | 'arteries' | 'eyes' | 'lungs' | 'heart' | 'hips'>> = [
  'head', 'throat', 'chest', 'stomach',
  'left_shoulder', 'right_shoulder', 'left_arm', 'right_arm',
  'left_thigh', 'right_thigh', 'left_knee', 'right_knee',
  'left_calf', 'right_calf', 'left_foot', 'right_foot',
];

/**
 * Anatomically sculpted, symmetrically balanced human figure path on viewBox 300x500 (center X = 150).
 * Captures realistic trapezius, deltoids, arms, wrists, hands, ribcage taper, hips, quadriceps, knees, calves, ankles, and feet.
 */
const SCULPTED_BODY_PATH = `
  M 139 78
  C 138 89, 134 98, 122 103
  C 109 107, 98 111, 91 122
  C 85 132, 81 148, 77 170
  C 74 186, 71 200, 67 216
  C 64 228, 62 238, 58 248
  C 53 259, 55 270, 61 271
  C 66 272, 70 264, 72 254
  C 74 246, 76 244, 78 248
  C 81 245, 79 235, 81 224
  C 86 206, 92 186, 96 168
  C 99 156, 103 145, 107 141
  C 108 156, 111 172, 114 186
  C 116 196, 116 205, 112 216
  C 107 230, 105 245, 106 262
  C 107 284, 109 308, 113 332
  C 114 342, 113 350, 111 360
  C 107 378, 107 398, 112 418
  C 114 428, 115 436, 113 443
  C 110 450, 101 454, 101 460
  C 101 466, 112 468, 124 466
  C 132 464, 135 457, 134 446
  C 133 436, 133 426, 136 414
  C 140 396, 141 378, 138 358
  C 137 348, 137 340, 139 332
  C 144 310, 147 284, 149 266
  C 149.6 262, 150.4 262, 151 266
  C 153 284, 156 310, 161 332
  C 163 340, 163 348, 162 358
  C 159 378, 160 396, 164 414
  C 167 426, 167 436, 166 446
  C 165 457, 168 464, 176 466
  C 188 468, 199 466, 199 460
  C 199 454, 190 450, 187 443
  C 185 436, 186 428, 188 418
  C 193 398, 193 378, 189 360
  C 187 350, 186 342, 187 332
  C 191 308, 193 284, 194 262
  C 195 245, 193 230, 188 216
  C 184 205, 184 196, 186 186
  C 189 172, 192 156, 193 141
  C 197 145, 201 156, 204 168
  C 208 186, 214 206, 219 224
  C 221 235, 219 245, 222 248
  C 224 244, 226 246, 228 254
  C 230 264, 234 272, 239 271
  C 245 270, 247 259, 242 248
  C 238 238, 236 228, 233 216
  C 229 200, 226 186, 223 170
  C 219 148, 215 132, 209 122
  C 202 111, 191 107, 178 103
  C 166 98, 162 89, 161 78
  Z
`;

/**
 * Sculpted anatomical head silhouette (crown, temples, ears, jaw taper, chin).
 */
const SCULPTED_HEAD_PATH = `
  M 150 20
  C 135 20, 126 30, 126 45
  C 126 47, 123 48, 123 53
  C 123 58, 126 60, 127 61
  C 129 69, 134 75, 141 79
  C 145 81, 155 81, 159 79
  C 166 75, 171 69, 173 61
  C 174 60, 177 58, 177 53
  C 177 48, 174 47, 174 45
  C 174 30, 165 20, 150 20
  Z
`;

export function BodyCanvasRN({
  lang = "en",
  regions,
  focus,
  effect,
  effectLevel,
  reading,
  askBodyTap,
  askBodyTapCaption,
  isSpeaking,
  isListening,
  onRegionTap,
}: BodyCanvasRNProps) {
  const breathingGroupRef = useRef<SVGGElement | null>(null);
  const heartRef = useRef<SVGPathElement | null>(null);
  const arteriesRef = useRef<SVGGElement | null>(null);
  const lungsRef = useRef<SVGGElement | null>(null);
  const feverAuraRef = useRef<SVGEllipseElement | null>(null);
  const acidWaveRef = useRef<SVGPathElement | null>(null);
  const sugarGroupRef = useRef<SVGGElement | null>(null);
  const pulseRingsRef = useRef<SVGGElement | null>(null);
  const gaugeArcRef = useRef<SVGPathElement | null>(null);

  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  const showPressureOrArteries =
    effect === 'pressure' || effect === 'flow' || regions.includes('heart') || regions.includes('arteries');
  const showLungs = effect === 'breath' || regions.includes('lungs');
  const showFever = effect === 'fever';
  const showAcid = effect === 'acid';
  const showSugar = effect === 'sugar';

  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const el = breathingGroupRef.current;
    if (!el || typeof el.animate !== 'function') return;
    const anim = el.animate(
      [
        { transform: 'scale(1, 1)', opacity: 0.98 },
        { transform: 'scale(1.014, 1.01)', opacity: 1 },
        { transform: 'scale(1, 1)', opacity: 0.98 },
      ],
      { duration: effect === 'breath' ? 2300 : 4400, iterations: Infinity, easing: 'ease-in-out' },
    );
    return () => anim.cancel();
  }, [effect]);

  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const heart = heartRef.current;
    const arteries = arteriesRef.current;
    const anims: Animation[] = [];
    if (heart && typeof heart.animate === 'function' && showPressureOrArteries) {
      const speed = effect === 'pressure' ? (effectLevel >= 3 ? 620 : 780) : 1050;
      anims.push(
        heart.animate(
          [
            { transform: 'scale(1)', opacity: 0.92 },
            { transform: 'scale(1.22)', opacity: 1 },
            { transform: 'scale(0.96)', opacity: 0.92 },
            { transform: 'scale(1.12)', opacity: 1 },
            { transform: 'scale(1)', opacity: 0.92 },
          ],
          { duration: speed, iterations: Infinity, easing: 'ease-in-out' },
        ),
      );
    }
    if (arteries && typeof arteries.animate === 'function' && showPressureOrArteries) {
      anims.push(
        arteries.animate(
          effect === 'pressure'
            ? [
                { opacity: 0.54, strokeWidth: '3.8px' },
                { opacity: 1, strokeWidth: '2.2px' },
                { opacity: 0.72, strokeWidth: '4.2px' },
                { opacity: 0.54, strokeWidth: '3.8px' },
              ]
            : [{ opacity: 0.45 }, { opacity: 0.95 }, { opacity: 0.45 }],
          { duration: effect === 'pressure' ? 840 : 1400, iterations: Infinity, easing: 'ease-in-out' },
        ),
      );
    }
    return () => anims.forEach((a) => a.cancel());
  }, [showPressureOrArteries, effect, effectLevel]);

  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const el = lungsRef.current;
    if (!el || !showLungs || typeof el.animate !== 'function') return;
    const anim = el.animate(
      [
        { transform: 'scale(0.95)', opacity: 0.48 },
        { transform: 'scale(1.08)', opacity: 0.92 },
        { transform: 'scale(0.95)', opacity: 0.48 },
      ],
      { duration: 2400, iterations: Infinity, easing: 'ease-in-out' },
    );
    return () => anim.cancel();
  }, [showLungs]);

  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const el = feverAuraRef.current;
    if (!el || !showFever || typeof el.animate !== 'function') return;
    const anim = el.animate(
      [
        { transform: 'translateY(6px) scale(0.96)', opacity: 0.28 },
        { transform: 'translateY(-6px) scale(1.06)', opacity: 0.68 },
        { transform: 'translateY(6px) scale(0.96)', opacity: 0.28 },
      ],
      { duration: 1800, iterations: Infinity, easing: 'ease-in-out' },
    );
    return () => anim.cancel();
  }, [showFever]);

  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const el = acidWaveRef.current;
    if (!el || !showAcid || typeof el.animate !== 'function') return;
    const anim = el.animate(
      [
        { transform: 'translateY(14px)', opacity: 0.25 },
        { transform: 'translateY(-10px)', opacity: 0.95 },
        { transform: 'translateY(14px)', opacity: 0.25 },
      ],
      { duration: 1600, iterations: Infinity, easing: 'ease-in-out' },
    );
    return () => anim.cancel();
  }, [showAcid]);

  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const el = sugarGroupRef.current;
    if (!el || !showSugar || typeof el.animate !== 'function') return;
    const anim = el.animate(
      [
        { transform: 'translateY(0px)', opacity: 0.55 },
        { transform: 'translateY(-8px)', opacity: 1 },
        { transform: 'translateY(0px)', opacity: 0.55 },
      ],
      { duration: 2000, iterations: Infinity, easing: 'ease-in-out' },
    );
    return () => anim.cancel();
  }, [showSugar]);

  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const container = pulseRingsRef.current;
    if (!container) return;
    const rings = Array.from(container.querySelectorAll<SVGEllipseElement>('[data-pulse-ring="true"]'));
    const anims: Animation[] = [];
    const duration = effect === 'nerve' ? 760 : effect === 'inflammation' ? 1600 : 1300;
    rings.forEach((ring, idx) => {
      if (typeof ring.animate !== 'function') return;
      anims.push(
        ring.animate(
          [
            { transform: 'scale(0.86)', opacity: 0.9 },
            { transform: 'scale(1.48)', opacity: 0.08 },
            { transform: 'scale(0.86)', opacity: 0.9 },
          ],
          { duration, delay: (idx % 2) * 280, iterations: Infinity, easing: 'ease-out' },
        ),
      );
    });
    return () => anims.forEach((a) => a.cancel());
  }, [regions, effect, effectLevel]);

  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const arc = gaugeArcRef.current;
    if (!arc || !reading || typeof arc.animate !== 'function') return;
    const ratio =
      reading.type === 'bp'
        ? Math.min(1, Math.max(0.15, (reading.value - 80) / 120))
        : reading.type === 'temp'
          ? reading.unit === '°C'
            ? Math.min(1, Math.max(0.15, (reading.value - 36) / 5))
            : Math.min(1, Math.max(0.15, (reading.value - 97) / 8))
          : Math.min(1, Math.max(0.15, (reading.value - 60) / 260));
    const totalLen = 126;
    const targetOffset = totalLen * (1 - ratio);
    const anim = arc.animate(
      [{ strokeDashoffset: totalLen }, { strokeDashoffset: targetOffset }],
      { duration: 760, fill: 'forwards', easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
    return () => anim.cancel();
  }, [reading]);

  const activeColor = effect ? EFFECT_COLORS[effect] : EFFECT_COLORS.pain;
  const primaryPointRegion = regions.find(
    (r): r is Exclude<BodyRegion, 'whole_body' | 'arteries'> =>
      r !== 'whole_body' && r !== 'arteries' && r !== 'heart' && r in REGION_COORDS,
  );
  const primaryCoord = primaryPointRegion ? REGION_COORDS[primaryPointRegion] : null;
  const secondaryHighlightRegions = regions.filter(
    (r): r is Exclude<BodyRegion, 'whole_body' | 'arteries'> =>
      r !== 'whole_body' && r !== 'arteries' && r !== primaryPointRegion && r in REGION_COORDS,
  );

  const showSideCues =
    focus === 'left_leg' ||
    focus === 'right_leg' ||
    focus === 'legs' ||
    Boolean(primaryPointRegion?.startsWith('left_')) ||
    Boolean(primaryPointRegion?.startsWith('right_'));

  function localizedRegion(region: string) {
    const canonical=region.replace(/^(left|right)_(.+)$/,'$2_$1');
    return labelRegion(canonical,lang);
  }
  const activeRegionLabel = hoveredRegion || (primaryPointRegion && localizedRegion(primaryPointRegion));

  return (
    <View style={styles.stageWrap}>
      {/* Studio Ambient Radial Backlight */}
      <View
        dataSet={{anatomyAura:""}}
        style={[
          styles.auraOrb,
          isListening && styles.auraListening,
          isSpeaking && styles.auraSpeaking,
        ]}
        pointerEvents="none"
      />

      {/* Active Region Precision Tag (glides cleanly when hovered or highlighted) */}
      {activeRegionLabel && !askBodyTap && (
        <View style={styles.regionPill}>
          <Text style={styles.regionPillText}>{activeRegionLabel}</Text>
        </View>
      )}

      {/* Ask-Body-Tap Prompt */}
      {askBodyTap && Boolean(askBodyTapCaption) && (
        <View style={styles.tapBanner}>
          <Text style={styles.tapBannerText}>{askBodyTapCaption}</Text>
        </View>
      )}

      {/* Precision Horological Vital Reading Gauge */}
      {reading && (
        <View dataSet={{anatomyReading:""}} style={styles.gaugeCard}>
          <svg viewBox="0 0 96 56" width={62} height={38} aria-hidden="true">
            <path d="M 8 48 A 40 40 0 0 1 88 48" fill="none" stroke="#E2EAE5" strokeWidth="7" strokeLinecap="round" />
            <path
              ref={gaugeArcRef}
              d="M 8 48 A 40 40 0 0 1 88 48"
              fill="none"
              stroke={reading.elevated ? MUNDE_COLORS.coral : MUNDE_COLORS.teal}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="126"
              strokeDashoffset="126"
            />
          </svg>
          <View>
            <Text style={styles.gaugeLabel}>{reading.label}</Text>
            <Text style={styles.gaugeValue}>
              {reading.value}
              {reading.secondaryValue ? `/${reading.secondaryValue}` : ''}
              <Text style={styles.gaugeUnit}> {reading.unit}</Text>
            </Text>
          </View>
        </View>
      )}

      {/* Sculptural 3D-Shaded Interactive Human Anatomy SVG */}
      <View style={styles.svgCenter}>
        <svg
          viewBox="0 0 300 500"
          style={{ width: '100%', maxWidth: 312, height: 'auto', maxHeight: 428, userSelect: 'none' }}
          role="group"
          aria-label={lang==='en'?'Interactive body diagram':'शरीर का इंटरैक्टिव चित्र'}
        >
          <defs>
            {/* 3-Point Alabaster-Jade Volumetric Body Gradient */}
            <linearGradient id="sculptPorcelainGrad" x1="0.12" y1="0.02" x2="0.92" y2="0.95">
              <stop offset="0%" stopColor="#F4F9FE" />
              <stop offset="28%" stopColor="#DAE9F5" />
              <stop offset="68%" stopColor="#AFCBDF" />
              <stop offset="100%" stopColor="#779DBA" />
            </linearGradient>

            {/* Volumetric Left-Key / Right-Core Side Shading Overlay */}
            <linearGradient id="sculptVolumeShade" x1="0" y1="0.3" x2="1" y2="0.35">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
              <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="72%" stopColor="#2A5E52" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#1B473D" stopOpacity="0.22" />
            </linearGradient>

            {/* Head Volumetric Radial Lighting */}
            <radialGradient id="sculptHeadGrad" cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#F9FCFA" />
              <stop offset="48%" stopColor="#D6E8E0" />
              <stop offset="100%" stopColor="#9EBFB2" />
            </radialGradient>

            {/* Crisp Botanical Rim Edge Stroke */}
            <linearGradient id="sculptRimStroke" x1="0.1" y1="0" x2="0.9" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#6D9B8D" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#356659" stopOpacity="0.72" />
            </linearGradient>

            {/* Translucent Torso Specular Center Highlight */}
            <radialGradient id="torsoLightPool" cx="46%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>

            {/* Studio Pedestal Floor Shadow */}
            <radialGradient id="pedestalShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0E2E26" stopOpacity="0.20" />
              <stop offset="55%" stopColor="#0E2E26" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0E2E26" stopOpacity="0" />
            </radialGradient>

            {/* Active Region Luminous Thermal Bloom */}
            <radialGradient id="activeFocusBloom" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={activeColor.primary} stopOpacity="0.68" />
              <stop offset="55%" stopColor={activeColor.primary} stopOpacity="0.22" />
              <stop offset="100%" stopColor={activeColor.primary} stopOpacity="0" />
            </radialGradient>

            {/* Fever Radiant Aura */}
            <radialGradient id="sageFeverGrad" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#D24E37" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#D24E37" stopOpacity="0" />
            </radialGradient>

            {/* Subtle Soft Drop Shadow for Sculptural Lift */}
            <filter id="figureElevation" x="-15%" y="-8%" width="130%" height="118%">
              <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#14372E" floodOpacity="0.11" />
            </filter>

            <filter id="glowCore" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>

            <clipPath id="bodyClipPath">
              <path d={SCULPTED_BODY_PATH} />
            </clipPath>
          </defs>

          {/* Architectural Spatial Calibration Pedestal Ring & Soft Shadow */}
          <ellipse cx="150" cy="472" rx="84" ry="13" fill="none" stroke="rgba(18, 105, 95, 0.14)" strokeWidth="1.2" />
          <ellipse cx="150" cy="472" rx="64" ry="9" fill="url(#pedestalShadow)" />

          <g
            style={{
              transform: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : FOCUS_TRANSFORMS[focus] || FOCUS_TRANSFORMS.full,
              transformOrigin: '150px 245px',
              transition: 'transform 660ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {showFever && (
              <ellipse
                ref={feverAuraRef}
                cx="150"
                cy="156"
                rx="96"
                ry="142"
                fill="url(#sageFeverGrad)"
                style={{ transformOrigin: '150px 156px' }}
              />
            )}

            {/* Sculpted Breathing Human Figure */}
            <g ref={breathingGroupRef} style={{ transformOrigin: '150px 160px' }} filter="url(#figureElevation)">
              {/* Body Base Sculpt */}
              <path
                d={SCULPTED_BODY_PATH}
                fill="url(#sculptPorcelainGrad)"
                stroke="url(#sculptRimStroke)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />

              {/* Volumetric 3D Shading & Soft Anatomical Sub-Contours clipped cleanly inside body */}
              <g clipPath="url(#bodyClipPath)" pointerEvents="none">
                <rect x="40" y="70" width="220" height="410" fill="url(#sculptVolumeShade)" />
                {/* Upper torso studio key light */}
                <ellipse cx="136" cy="148" rx="44" ry="56" fill="url(#torsoLightPool)" />
                {/* Subtle quad specular highlights */}
                <ellipse cx="122" cy="296" rx="11" ry="34" fill="#FFFFFF" opacity="0.28" />
                <ellipse cx="172" cy="296" rx="10" ry="32" fill="#FFFFFF" opacity="0.22" />
                {/* Subtle calf specular highlights */}
                <ellipse cx="121" cy="390" rx="8" ry="26" fill="#FFFFFF" opacity="0.24" />
                <ellipse cx="174" cy="390" rx="7" ry="24" fill="#FFFFFF" opacity="0.18" />

                {/* Refined Collarbone (Clavicle) Highlights */}
                <path d="M 114 113 Q 132 120 148 117" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" opacity="0.72" />
                <path d="M 186 113 Q 168 120 152 117" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" opacity="0.65" />

                {/* Delicate Anatomical Glass Lines (Sternum, Ribcage, Waist, Patella) */}
                <path d="M 150 119 L 150 228" fill="none" stroke="#4D7E70" strokeWidth="1" strokeLinecap="round" opacity="0.22" />
                <path d="M 119 148 Q 134 156 147 152" fill="none" stroke="#4D7E70" strokeWidth="1.15" strokeLinecap="round" opacity="0.26" />
                <path d="M 181 148 Q 166 156 153 152" fill="none" stroke="#4D7E70" strokeWidth="1.15" strokeLinecap="round" opacity="0.26" />
                <path d="M 122 168 Q 136 175 147 171" fill="none" stroke="#4D7E70" strokeWidth="1" strokeLinecap="round" opacity="0.20" />
                <path d="M 178 168 Q 164 175 153 171" fill="none" stroke="#4D7E70" strokeWidth="1" strokeLinecap="round" opacity="0.20" />
                <path d="M 124 234 Q 150 245 176 234" fill="none" stroke="#4D7E70" strokeWidth="1.1" strokeLinecap="round" opacity="0.22" />
                {/* Sculpted Knee (Patella) Curves */}
                <path d="M 118 345 Q 125 352 132 345" fill="none" stroke="#4D7E70" strokeWidth="1.35" strokeLinecap="round" opacity="0.34" />
                <path d="M 168 345 Q 175 352 182 345" fill="none" stroke="#4D7E70" strokeWidth="1.35" strokeLinecap="round" opacity="0.34" />
                {/* Subtle Neck Shadow under Chin */}
                <ellipse cx="150" cy="83" rx="11" ry="4.5" fill="#2A584D" opacity="0.16" />
              </g>

              {/* Sculpted Head with Realistic Jaw, Ears & Studio Specular */}
              <path
                d={SCULPTED_HEAD_PATH}
                fill="url(#sculptHeadGrad)"
                stroke="url(#sculptRimStroke)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Soft temple studio key-light arc */}
              <path
                d="M 134 34 C 138 26, 145 23, 154 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.78"
              />
              {/* Calm minimal brow / nose bridge artistic suggestion */}
              <path
                d="M 139 48 Q 144 46 148 48 M 152 48 Q 156 46 161 48"
                fill="none"
                stroke="#4D7E70"
                strokeWidth="1.1"
                strokeLinecap="round"
                opacity="0.28"
              />
            </g>

            {/* Arterial Vascular Tree & Descending Aorta (BP / Pressure / Flow) */}
            {showPressureOrArteries && (
              <g ref={arteriesRef} fill="none" stroke={effect === 'flow' ? '#12695F' : '#D24E37'} strokeLinecap="round">
                {/* Aortic arch & thoracic/abdominal aorta */}
                <path d="M 157 142 C 157 124, 148 122, 148 134 L 150 242" strokeWidth="3.6" />
                {/* Iliac bifurcation into femoral & tibial leg arteries */}
                <path d="M 150 242 C 138 266, 128 320, 124 426" strokeWidth="2.9" />
                <path d="M 150 242 C 162 266, 172 320, 176 426" strokeWidth="2.9" />
                {/* Carotid arteries */}
                <path d="M 148 124 L 146 66" strokeWidth="2" opacity="0.78" />
                <path d="M 154 124 L 154 66" strokeWidth="2" opacity="0.72" />
                {/* Subclavian / brachial arm arteries */}
                <path d="M 148 124 C 122 122, 98 132, 76 218" strokeWidth="2" opacity="0.68" />
                <path d="M 154 124 C 178 122, 202 132, 224 218" strokeWidth="2" opacity="0.68" />
              </g>
            )}

            {/* Anatomical Pulsing Heart */}
            {showPressureOrArteries && (
              <path
                ref={heartRef}
                d="M160 156 C160 156 144 146 144 135.5 C144 129.5 148.5 125.5 153.5 125.5 C156.8 125.5 159 127.8 160 130 C161 127.8 163.2 125.5 166.5 125.5 C171.5 125.5 176 129.5 176 135.5 C176 146 160 156 160 156 Z"
                fill="#D24E37"
                stroke="#FFFFFF"
                strokeWidth="1.6"
                style={{ transformOrigin: '160px 141px' }}
                filter="url(#glowCore)"
              />
            )}

            {/* Translucent Sculpted Lungs with Bronchial Branches */}
            {showLungs && (
              <g ref={lungsRef} style={{ transformOrigin: '150px 146px' }}>
                <path
                  d="M144 121 C128 124, 117 142, 119 162 C121 174, 136 173, 144 165 Z"
                  fill="rgba(18, 105, 95, 0.28)"
                  stroke="#12695F"
                  strokeWidth="1.8"
                />
                <path
                  d="M156 121 C172 124, 183 142, 181 162 C179 174, 164 173, 156 165 Z"
                  fill="rgba(18, 105, 95, 0.28)"
                  stroke="#12695F"
                  strokeWidth="1.8"
                />
                <path
                  d="M 150 102 L 150 132 M 150 132 L 136 144 M 150 132 L 164 144"
                  fill="none"
                  stroke="#0A463F"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </g>
            )}

            {/* Acid Reflux Wave */}
            {showAcid && (
              <path
                ref={acidWaveRef}
                d="M142 204 Q150 176 148 148 Q152 124 150 100"
                fill="none"
                stroke="#D96B27"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray="6 6"
              />
            )}

            {/* Blood Sugar Floating Micro-Particles */}
            {showSugar && (
              <g ref={sugarGroupRef} fill="#D97706">
                <circle cx="138" cy="190" r="3.4" />
                <circle cx="162" cy="202" r="3.4" />
                <circle cx="150" cy="222" r="3" />
                <circle cx="140" cy="260" r="3" />
                <circle cx="160" cy="278" r="3.4" />
              </g>
            )}

            {/* Precision Luminous Region Focus Reticles */}
            <g ref={pulseRingsRef}>
              {primaryCoord && (
                <g
                  style={{
                    transform: `translate(${primaryCoord.cx}px, ${primaryCoord.cy}px)`,
                    transition: 'transform 400ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  {/* Soft radial thermal bloom */}
                  <ellipse
                    cx="0"
                    cy="0"
                    rx={primaryCoord.rx + 18}
                    ry={primaryCoord.ry + 18}
                    fill="url(#activeFocusBloom)"
                  />
                  {/* Animated expanding pulse halo */}
                  <ellipse
                    data-pulse-ring="true"
                    cx="0"
                    cy="0"
                    rx={primaryCoord.rx + 10}
                    ry={primaryCoord.ry + 10}
                    fill={activeColor.soft}
                    stroke={activeColor.primary}
                    strokeWidth="2"
                    style={{ transformOrigin: '0px 0px' }}
                  />
                  {/* Inner glowing core */}
                  <ellipse
                    cx="0"
                    cy="0"
                    rx={primaryCoord.rx * 0.54}
                    ry={primaryCoord.ry * 0.54}
                    fill={activeColor.primary}
                    opacity="0.72"
                    filter="url(#glowCore)"
                  />
                  {/* Crisp center target pin */}
                  <circle cx="0" cy="0" r="4.5" fill="#FFFFFF" opacity="0.96" />
                </g>
              )}

              {secondaryHighlightRegions.map((reg) => {
                const coord = REGION_COORDS[reg];
                if (!coord) return null;
                return (
                  <g key={reg} transform={`translate(${coord.cx}, ${coord.cy})`}>
                    <ellipse
                      data-pulse-ring="true"
                      cx="0"
                      cy="0"
                      rx={coord.rx + 8}
                      ry={coord.ry + 8}
                      fill={activeColor.soft}
                      stroke={activeColor.primary}
                      strokeWidth="1.9"
                      style={{ transformOrigin: '0px 0px' }}
                    />
                    <ellipse
                      cx="0"
                      cy="0"
                      rx={coord.rx * 0.55}
                      ry={coord.ry * 0.55}
                      fill={activeColor.primary}
                      opacity="0.58"
                    />
                  </g>
                );
              })}
            </g>

            {Object.entries({...REGION_COORDS,whole_body:{cx:150,cy:245},arteries:{cx:150,cy:152}}).map(([id,c])=>
              <circle key={'anchor-'+id} data-anchor={id} cx={c.cx} cy={c.cy} r={1} fill="none" pointerEvents="none"/>)}
            {/* Interactive Touch & Hover Hit Zones */}
            {TAPPABLE_REGIONS.map((reg) => {
              const coord = REGION_COORDS[reg];
              return (
                <ellipse
                  key={`tap-${reg}`}
                  className="munde-body-hit"
                  cx={coord.cx}
                  cy={coord.cy}
                  rx={Math.max(20, coord.rx)}
                  ry={Math.max(20, coord.ry)}
                  fill={askBodyTap ? 'rgba(18,105,95,0.08)' : 'transparent'}
                  stroke={askBodyTap ? 'rgba(18,105,95,0.34)' : 'transparent'}
                  strokeDasharray={askBodyTap ? '3 3' : undefined}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-label={localizedRegion(reg)}
                  onMouseEnter={() => setHoveredRegion(localizedRegion(reg))}
                  onMouseLeave={() => setHoveredRegion(null)}
                  onClick={() => onRegionTap(reg)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onRegionTap(reg);
                    }
                  }}
                />
              );
            })}
          </g>
        </svg>
      </View>

      {showSideCues && (
        <View style={styles.sideCueRow} pointerEvents="none">
          <Text style={styles.sideCueText}>Right</Text>
          <Text style={styles.sideCueText}>Left</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stageWrap: {
    flex: 1,
    width: '100%',
    minHeight: 432,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  auraOrb: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(18, 105, 95, 0.065)',
  },
  auraListening: {
    backgroundColor: 'rgba(210, 78, 55, 0.12)',
  },
  auraSpeaking: {
    backgroundColor: 'rgba(18, 105, 95, 0.14)',
  },
  svgCenter: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  regionPill: {
    position: 'absolute',
    top: 18,
    left: 18,
    zIndex: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
    shadowColor: '#0A221B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
  },
  regionPillText: {
    fontSize: 15,
    fontWeight: '700',
    color: MUNDE_COLORS.tealDeep,
    fontFamily: FONT_FAMILY,
  },
  gaugeCard: {
    position: 'absolute',
    top: 18,
    right: 18,
    zIndex: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
    shadowColor: '#0A221B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.09,
    shadowRadius: 20,
  },
  gaugeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: MUNDE_COLORS.inkMuted,
    letterSpacing: 0.3,
    fontFamily: FONT_FAMILY,
  },
  gaugeValue: {
    fontSize: 23,
    fontWeight: '800',
    color: MUNDE_COLORS.ink,
    fontVariant: ['tabular-nums'],
    fontFamily: FONT_FAMILY,
  },
  gaugeUnit: {
    fontSize: 13,
    fontWeight: '600',
    color: MUNDE_COLORS.inkMuted,
  },
  tapBanner: {
    position: 'absolute',
    top: 18,
    left: 18,
    zIndex: 12,
    backgroundColor: MUNDE_COLORS.tealDeep,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  tapBannerText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY,
  },
  sideCueRow: {
    position: 'absolute',
    bottom: 14,
    left: 26,
    right: 26,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 5,
  },
  sideCueText: {
    fontSize: 13,
    fontWeight: '700',
    color: MUNDE_COLORS.inkSubtle,
    letterSpacing: 0.4,
    fontFamily: FONT_FAMILY,
  },
});
