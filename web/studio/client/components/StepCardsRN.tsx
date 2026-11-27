import { BellPlus, Check } from 'lucide-react';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StepIcon } from '../../src/components/StepIcons';
import type { StepItem } from '../../src/types/munde';
import { FONT_FAMILY, MUNDE_COLORS } from '../theme/styles';

interface StepCardsRNProps {
  steps: StepItem[];
  onSaveReminder?: (step: StepItem) => void;
}

export function StepCardsRN({ steps, onSaveReminder }: StepCardsRNProps) {
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});

  if (steps.length === 0) return null;

  return (
    <View style={styles.grid} accessibilityLabel="Suggested next steps">
      {steps.map((step, index) => {
        const key = `${step.icon}-${step.caption}-${index}`;
        const isSaved = Boolean(savedKeys[key]);

        return (
          <View key={key} style={styles.card}>
            <View style={styles.iconBox}>
              <StepIcon icon={step.icon} size={34} />
            </View>
            <Text style={styles.caption}>{step.caption}</Text>
            {onSaveReminder && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Set reminder for ${step.caption}`}
                onPress={() => {
                  setSavedKeys((prev) => ({ ...prev, [key]: true }));
                  onSaveReminder(step);
                }}
                style={({ pressed }) => [
                  styles.remindBtn,
                  isSaved && styles.remindBtnSaved,
                  pressed && styles.pressed,
                ]}
              >
                {isSaved ? (
                  <Check size={19} color="#FFFFFF" />
                ) : (
                  <BellPlus size={19} color={MUNDE_COLORS.tealDeep} />
                )}
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    width: '100%',
  },
  card: {
    flexGrow: 1,
    flexBasis: 245,
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 16,
    backgroundColor: MUNDE_COLORS.surfaceSolid,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
    shadowColor: '#0A221B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.055,
    shadowRadius: 22,
    animationName: 'mundeCardFadeIn',
    animationDuration: '360ms',
    animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
  } as Record<string, unknown>,
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: MUNDE_COLORS.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    flex: 1,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: MUNDE_COLORS.ink,
    fontFamily: FONT_FAMILY,
  },
  remindBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: MUNDE_COLORS.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remindBtnSaved: {
    backgroundColor: MUNDE_COLORS.teal,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
