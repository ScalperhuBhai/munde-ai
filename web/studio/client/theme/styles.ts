import { StyleSheet } from 'react-native';

/**
 * Munde AI Flagship Sanctuary Design System (React Native StyleSheet)
 * Editorial silk-mineral palette + deep botanical-obsidian dock contrast + 20px+ WCAG AAA legibility.
 */
export const MUNDE_COLORS = {
  // Silk-ivory & botanical-mineral field (60% calm canvas)
  canvasTop: '#FAFBF8',
  canvasMid: '#F1F5F0',
  canvasBottom: '#DFE9E1',

  // Structural surfaces (30% porcelain & luminous frosted glass)
  surfaceGlass: 'rgba(255, 255, 255, 0.78)',
  surfaceGlassStrong: 'rgba(255, 255, 255, 0.94)',
  surfaceSolid: '#FFFFFF',
  surfaceSoft: '#F3F6F3',
  surfaceMuted: '#E7EFE9',
  surfaceObsidian: 'rgba(13, 28, 23, 0.90)',
  borderHairline: 'rgba(14, 31, 25, 0.08)',
  borderHairlineStrong: 'rgba(14, 31, 25, 0.14)',
  borderGlass: 'rgba(255, 255, 255, 0.96)',

  // High-contrast ink typography
  ink: '#0E1F19',
  inkMuted: '#445B53',
  inkSubtle: '#627870',
  inkOnDark: '#FFFFFF',

  // Signature botanical emerald-teal & clinical coral (10% accent budget)
  teal: '#12695F',
  tealDeep: '#0A463F',
  tealBright: '#1B8578',
  tealSoft: '#E2F1EE',
  tealGlow: 'rgba(18, 105, 95, 0.28)',
  coral: '#D24E37',
  coralDeep: '#9E311E',
  coralSoft: '#FDF0ED',
  coralGlow: 'rgba(210, 78, 55, 0.34)',

  // Red Flag Safety Overrides
  emergencyBg: '#B91C1C',
  helplineBg: '#1E4E68',
};

export const DISPLAY_FONT =
  "'Fraunces', 'Noto Sans Devanagari', 'Noto Sans Tamil', 'Noto Sans Bengali', 'Noto Sans Arabic', Georgia, serif";

export const FONT_FAMILY =
  "'Plus Jakarta Sans', 'Noto Sans Devanagari', 'Noto Sans Tamil', 'Noto Sans Bengali', 'Noto Sans Arabic', system-ui, -apple-system, sans-serif";

export const layoutStyles = StyleSheet.create({
  rootShell: {
    flex: 1,
    minHeight: '100vh' as unknown as number,
    width: '100%',
    backgroundColor: MUNDE_COLORS.canvasMid,
    backgroundImage:
      'radial-gradient(ellipse 90% 55% at 18% -8%, rgba(255, 255, 255, 0.98) 0%, rgba(255, 255, 255, 0) 62%), radial-gradient(ellipse 65% 50% at 88% 12%, rgba(206, 229, 220, 0.48) 0%, rgba(206, 229, 220, 0) 68%), linear-gradient(174deg, #FAFBF8 0%, #F1F5F0 52%, #DFE9E1 100%)',
  } as Record<string, unknown>,

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 150,
    alignItems: 'center',
  },

  container: {
    width: '100%',
    maxWidth: 1120,
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 24,
  },

  // Minimal luxury single-row top bar
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingBottom: 4,
  },
  headerRowRtl: {
    flexDirection: 'row-reverse',
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: MUNDE_COLORS.tealDeep,
    backgroundImage: 'linear-gradient(145deg, #197B70 0%, #0A463F 100%)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A463F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
  } as Record<string, unknown>,
  brandTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: MUNDE_COLORS.ink,
    letterSpacing: -0.4,
    fontFamily: DISPLAY_FONT,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  circleIconBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: MUNDE_COLORS.surfaceGlassStrong,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E1F19',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
  },
  langPillBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 23,
    backgroundColor: MUNDE_COLORS.surfaceGlassStrong,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#0E1F19',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
  },
  langPillText: {
    fontSize: 16,
    fontWeight: '700',
    color: MUNDE_COLORS.ink,
    fontFamily: FONT_FAMILY,
  },

  // Editorial Welcome Title & Quiet Medical Disclaimer
  welcomeBlock: {
    gap: 6,
  },
  welcomeHeadline: {
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '600',
    color: MUNDE_COLORS.ink,
    letterSpacing: -0.9,
    fontFamily: DISPLAY_FONT,
  },
  disclaimerLine: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '500',
    color: MUNDE_COLORS.inkMuted,
    fontFamily: FONT_FAMILY,
  },

  // Quiet Remembered Context Hairline Strip
  memoryBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 20,
    backgroundColor: MUNDE_COLORS.surfaceGlass,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
  },
  memoryText: {
    fontSize: 19,
    fontWeight: '600',
    color: MUNDE_COLORS.tealDeep,
    fontFamily: FONT_FAMILY,
    flexShrink: 1,
  },
  forgetBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: MUNDE_COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgetBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: MUNDE_COLORS.tealDeep,
    fontFamily: FONT_FAMILY,
  },

  // Responsive 2-column editorial stage on desktop, fluid single column on mobile
  mainGridDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 36,
  },
  mainGridMobile: {
    flexDirection: 'column',
    gap: 24,
  },
  leftColumn: {
    flex: 5,
    minWidth: 0,
  },
  rightColumn: {
    flex: 7,
    minWidth: 0,
    gap: 22,
    justifyContent: 'center',
  },

  // Gallery-Grade Sculptural Body Sanctuary Stage
  heroCard: {
    borderRadius: 36,
    overflow: 'hidden',
    backgroundColor: MUNDE_COLORS.surfaceGlassStrong,
    backgroundImage:
      'radial-gradient(circle at 50% 34%, rgba(255, 255, 255, 0.98) 0%, rgba(240, 246, 242, 0.88) 62%, rgba(224, 236, 229, 0.86) 100%)',
    borderWidth: 1.5,
    borderColor: MUNDE_COLORS.borderGlass,
    minHeight: 448,
    justifyContent: 'center',
    shadowColor: '#0A221B',
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.08,
    shadowRadius: 42,
    position: 'relative',
    backdropFilter: 'blur(26px)',
  } as Record<string, unknown>,

  // Unboxed Editorial Response Stage (whitespace over nested boxes)
  captionCard: {
    paddingVertical: 6,
    gap: 14,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  statusLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: MUNDE_COLORS.teal,
    letterSpacing: 0.2,
    fontFamily: FONT_FAMILY,
  },
  causeHeadline: {
    fontSize: 36,
    lineHeight: 43,
    fontWeight: '600',
    color: MUNDE_COLORS.coral,
    letterSpacing: -0.7,
    fontFamily: DISPLAY_FONT,
  },
  spokenCaption: {
    fontSize: 25,
    lineHeight: 36,
    fontWeight: '600',
    color: MUNDE_COLORS.ink,
    letterSpacing: -0.2,
    fontFamily: FONT_FAMILY,
  },
  liveTranscriptText: {
    fontSize: 24,
    lineHeight: 34,
    fontWeight: '600',
    color: MUNDE_COLORS.tealDeep,
    letterSpacing: -0.2,
    fontFamily: FONT_FAMILY,
  },
  errorCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: MUNDE_COLORS.coralSoft,
    borderWidth: 1,
    borderColor: 'rgba(210, 78, 55, 0.26)',
  },
  errorText: {
    fontSize: 18,
    fontWeight: '700',
    color: MUNDE_COLORS.coralDeep,
    fontFamily: FONT_FAMILY,
  },

  // Generic luxury glass card for Explore, Care, Profile tabs
  glassCard: {
    borderRadius: 30,
    padding: 26,
    backgroundColor: MUNDE_COLORS.surfaceGlassStrong,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderGlass,
    gap: 18,
    shadowColor: '#0A221B',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.05,
    shadowRadius: 28,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: '600',
    color: MUNDE_COLORS.ink,
    letterSpacing: -0.4,
    fontFamily: DISPLAY_FONT,
  },
  sectionSub: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '500',
    color: MUNDE_COLORS.inkMuted,
    fontFamily: FONT_FAMILY,
  },
});
