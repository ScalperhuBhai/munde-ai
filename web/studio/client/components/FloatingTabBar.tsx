import { Compass, Heart, Home, Loader2, Mic, Square, User } from 'lucide-react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AppPhase } from '../../src/types/munde';
import { FONT_FAMILY, MUNDE_COLORS } from '../theme/styles';

export type MundeRoute = '/' | '/explore' | '/care' | '/profile';

interface FloatingTabBarProps {
  activeRoute: MundeRoute;
  isRtl: boolean;
  phase: AppPhase;
  voiceLevel: number;
  micLabel: string;
  onNavigate: (route: MundeRoute) => void;
  onMicPress: () => void;
}

const LEFT_TABS: Array<{ route: MundeRoute; label: string }> = [
  { route: '/', label: 'Home' },
  { route: '/explore', label: 'Body' },
];

const RIGHT_TABS: Array<{ route: MundeRoute; label: string }> = [
  { route: '/care', label: 'Care' },
  { route: '/profile', label: 'Profile' },
];

export function FloatingTabBar({
  activeRoute,
  isRtl,
  phase,
  voiceLevel,
  micLabel,
  onNavigate,
  onMicPress,
}: FloatingTabBarProps) {

  const isListening = phase === 'listening';
  const isThinking = phase === 'thinking';
  const isSpeaking = phase === 'speaking';

  const renderIcon = (route: MundeRoute, active: boolean) => {
    const color = active ? '#FFFFFF' : 'rgba(229, 238, 234, 0.64)';
    switch (route) {
      case '/':
        return <Home size={21} color={color} strokeWidth={active ? 2.4 : 1.8} />;
      case '/explore':
        return <Compass size={21} color={color} strokeWidth={active ? 2.4 : 1.8} />;
      case '/care':
        return <Heart size={21} color={color} strokeWidth={active ? 2.4 : 1.8} />;
      case '/profile':
        return <User size={21} color={color} strokeWidth={active ? 2.4 : 1.8} />;
    }
  };

  const renderTab = (tab: { route: MundeRoute; label: string }) => {
    const isActive = activeRoute === tab.route;
    return (
      <Pressable
        key={tab.route}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
        accessibilityLabel={tab.label}
        onPress={() => onNavigate(tab.route)}
        style={({ pressed }) => [
          styles.navItem,
          isActive && styles.navItemActive,
          pressed && styles.pressed,
        ]}
      >
        {renderIcon(tab.route, isActive)}
        <Text
          style={[styles.navLabel, isActive && styles.navLabelActive]}
          numberOfLines={1}
        >
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  const leftGroup = isRtl ? RIGHT_TABS : LEFT_TABS;
  const rightGroup = isRtl ? LEFT_TABS : RIGHT_TABS;
  const liveScale = isListening ? 1 + Math.min(0.18, voiceLevel * 0.25) : 1;

  return (
    <View style={styles.dockOuter} pointerEvents="box-none">
      <View style={styles.dockShell} accessibilityRole="tablist">
        {/* Left Navigation Pair */}
        <View style={[styles.tabGroup, isRtl && styles.rowRtl]}>
          {leftGroup.map(renderTab)}
        </View>

        {/* SINGLE Sculptural Center Mic Orb (The only mic button in the entire app) */}
        <View style={styles.centerOrbSlot}>
          {/* Dual Concentric Acoustic Ripples */}
          <View
            pointerEvents="none"
            style={[
              styles.orbPulseRing,
              isListening
                ? styles.orbPulseRingListening
                : isSpeaking
                  ? styles.orbPulseRingSpeaking
                  : styles.orbPulseRingIdle,
            ]}
          />
          {(isListening || isSpeaking) && (
            <View
              pointerEvents="none"
              style={[
                styles.orbPulseRing,
                isListening ? styles.orbPulseDelayedListening : styles.orbPulseDelayedSpeaking,
              ]}
            />
          )}
          {isListening && (
            <View
              pointerEvents="none"
              style={[
                styles.orbVoiceHalo,
                { transform: [{ scale: liveScale }] },
              ]}
            />
          )}

          {/* Sculpted Outer Ring Cradle */}
          <View style={styles.orbCradle}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={micLabel}


              onPress={onMicPress}
              style={({ pressed }) => [
                styles.micOrb,
                isListening && styles.micOrbListening,
                isSpeaking && styles.micOrbSpeaking,
                pressed && styles.micOrbPressed,
              ]}
            >
              <View style={styles.micOrbTopSpecular} pointerEvents="none" />
              {isListening ? (
                <Square size={24} color="#FFFFFF" fill="#FFFFFF" />
              ) : isThinking ? (
                <Loader2 size={28} color="#FFFFFF" />
              ) : (
                <Mic size={31} color="#FFFFFF" strokeWidth={2.2} />
              )}
            </Pressable>
          </View>

          <Text style={styles.micCaption} numberOfLines={1}>
            {micLabel}
          </Text>
        </View>

        {/* Right Navigation Pair */}
        <View style={[styles.tabGroup, isRtl && styles.rowRtl]}>
          {rightGroup.map(renderTab)}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockOuter: {
    position: 'fixed' as unknown as 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 14,
    zIndex: 45,
    pointerEvents: 'box-none',
  },
  dockShell: {
    width: '100%',
    maxWidth: 448,
    height: 74,
    borderRadius: 37,
    paddingHorizontal: 14,
    backgroundColor: MUNDE_COLORS.surfaceObsidian,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#071510',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.28,
    shadowRadius: 36,
    backdropFilter: 'blur(28px)',
  } as Record<string, unknown>,
  tabGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: 2,
  },
  rowRtl: {
    flexDirection: 'row-reverse',
  },
  navItem: {
    minWidth: 56,
    minHeight: 52,
    borderRadius: 22,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  navItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(229, 238, 234, 0.66)',
    letterSpacing: 0.2,
    fontFamily: FONT_FAMILY,
  },
  navLabelActive: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
  centerOrbSlot: {
    width: 104,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -28,
    position: 'relative',
  },
  orbCradle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    padding: 4,
    backgroundColor: '#F3F6F2',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#071510',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.26,
    shadowRadius: 20,
  },
  orbPulseRing: {
    position: 'absolute',
    top: 3,
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  orbPulseRingIdle: {
    backgroundColor: 'rgba(27, 133, 120, 0.28)',
    animationName: 'mundeOrbBreathe',
    animationDuration: '3.8s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
  } as Record<string, unknown>,
  orbPulseRingListening: {
    backgroundColor: 'rgba(210, 78, 55, 0.44)',
    animationName: 'mundeOrbPulse',
    animationDuration: '1.35s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-out',
  } as Record<string, unknown>,
  orbPulseDelayedListening: {
    backgroundColor: 'rgba(210, 78, 55, 0.28)',
    animationName: 'mundeOrbPulseDelayed',
    animationDuration: '1.35s',
    animationDelay: '0.45s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-out',
  } as Record<string, unknown>,
  orbPulseRingSpeaking: {
    backgroundColor: 'rgba(27, 133, 120, 0.36)',
    animationName: 'mundeOrbPulse',
    animationDuration: '1.9s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-out',
  } as Record<string, unknown>,
  orbPulseDelayedSpeaking: {
    backgroundColor: 'rgba(27, 133, 120, 0.22)',
    animationName: 'mundeOrbPulseDelayed',
    animationDuration: '1.9s',
    animationDelay: '0.6s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-out',
  } as Record<string, unknown>,
  orbVoiceHalo: {
    position: 'absolute',
    top: -4,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(210, 78, 55, 0.22)',
  },
  micOrb: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: MUNDE_COLORS.teal,
    backgroundImage: 'linear-gradient(148deg, #249689 0%, #12695F 56%, #093E38 100%)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A463F',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.42,
    shadowRadius: 20,
    overflow: 'hidden',
  } as Record<string, unknown>,
  micOrbListening: {
    backgroundColor: MUNDE_COLORS.coral,
    backgroundImage: 'linear-gradient(148deg, #F0715A 0%, #D24E37 56%, #9E311E 100%)',
    shadowColor: '#B53823',
    shadowOpacity: 0.48,
  } as Record<string, unknown>,
  micOrbSpeaking: {
    backgroundColor: MUNDE_COLORS.tealDeep,
    backgroundImage: 'linear-gradient(148deg, #218C80 0%, #0D544C 100%)',
  } as Record<string, unknown>,
  micOrbPressed: {
    transform: [{ scale: 0.93 }],
  },
  micOrbTopSpecular: {
    position: 'absolute',
    top: 3,
    left: 12,
    right: 12,
    height: 22,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
  },
  micCaption: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.92)',
    letterSpacing: 0.2,
    fontFamily: FONT_FAMILY,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.85,
  },
});
