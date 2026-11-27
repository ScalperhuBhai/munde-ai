import { ArrowLeft, HeartHandshake, PhoneCall } from 'lucide-react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { FONT_FAMILY, MUNDE_COLORS } from '../theme/styles';

interface RedFlagOverlayRNProps {
  message: string;
  number: string;
  helplineType: 'emergency' | 'suicide';
  helplineName?: string;
  spokenLine: string;
  callLabel: string;
  backLabel: string;
  isRtl: boolean;
  onDismiss: () => void;
}

export function RedFlagOverlayRN({
  message,
  number,
  helplineType,
  helplineName,
  spokenLine,
  callLabel,
  backLabel,
  isRtl,
  onDismiss,
}: RedFlagOverlayRNProps) {
  const isSuicide = helplineType === 'suicide';
  const sanitizedDial = number.replace(/[^\d+]/g, '');

  const handleDial = () => {
    if (!sanitizedDial) return;
    void Linking.openURL(`tel:${sanitizedDial}`);
  };

  return (
    <View
      style={[
        styles.overlay,
        isSuicide ? styles.suicideBg : styles.emergencyBg,
      ]}
      accessibilityRole="alert"
    >
      <View style={[styles.topRow, isRtl && styles.rowRtl]}>
        <Pressable
          accessibilityRole="button"
          onPress={onDismiss}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <ArrowLeft size={22} color="#FFFFFF" />
          <Text style={styles.backText}>{backLabel}</Text>
        </Pressable>
        <Text style={styles.brandText}>Munde AI</Text>
      </View>

      <View style={styles.centerBlock}>
        <View style={styles.iconCircle}>
          {isSuicide ? (
            <HeartHandshake size={46} color="#FFFFFF" />
          ) : (
            <PhoneCall size={46} color="#FFFFFF" />
          )}
        </View>

        <Text style={styles.headline}>{message}</Text>

        {spokenLine ? <Text style={styles.spokenText}>{spokenLine}</Text> : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Call ${number}`}
          onPress={handleDial}
          style={({ pressed }) => [styles.callBtn, pressed && styles.pressed]}
        >
          <PhoneCall size={34} color={isSuicide ? MUNDE_COLORS.helplineBg : MUNDE_COLORS.emergencyBg} />
          <Text
            style={[
              styles.callBtnText,
              isSuicide ? styles.suicideInk : styles.emergencyInk,
            ]}
          >
            {helplineName ? `${helplineName} · ` : ''}
            {number}
          </Text>
        </Pressable>

        <Text style={styles.callSub}>{callLabel}</Text>
      </View>

      <View style={styles.bottomSpacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'fixed' as unknown as 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    padding: 24,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emergencyBg: {
    backgroundColor: MUNDE_COLORS.emergencyBg,
  },
  suicideBg: {
    backgroundColor: MUNDE_COLORS.helplineBg,
  },
  topRow: {
    width: '100%',
    maxWidth: 640,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowRtl: {
    flexDirection: 'row-reverse',
  },
  backBtn: {
    minHeight: 50,
    paddingHorizontal: 18,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY,
  },
  brandText: {
    fontSize: 18,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.92)',
    fontFamily: FONT_FAMILY,
  },
  centerBlock: {
    width: '100%',
    maxWidth: 600,
    alignItems: 'center',
    gap: 22,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    fontFamily: FONT_FAMILY,
  },
  spokenText: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.96)',
    textAlign: 'center',
    fontFamily: FONT_FAMILY,
  },
  callBtn: {
    width: '100%',
    maxWidth: 440,
    minHeight: 84,
    paddingHorizontal: 28,
    paddingVertical: 18,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
  },
  callBtnText: {
    fontSize: 30,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    fontFamily: FONT_FAMILY,
  },
  emergencyInk: {
    color: MUNDE_COLORS.emergencyBg,
  },
  suicideInk: {
    color: MUNDE_COLORS.helplineBg,
  },
  callSub: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.92)',
    fontFamily: FONT_FAMILY,
  },
  bottomSpacer: {
    height: 16,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
});
