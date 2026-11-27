import {
  BellPlus,
  Check,
  Clock,
  LogIn,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StepIcon } from '../../src/components/StepIcons';
import type { StepIconType } from '../../src/types/munde';
import { useMunde } from '../context/MundeContext';
import { FONT_FAMILY, layoutStyles, MUNDE_COLORS } from '../theme/styles';

function formatShortTime(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recent';
  }
}

export default function CareScreen() {
  const {
    uiCopy,
    isRtl,
    user,
    signInWithGoogle,
    visits,
    reminders,
    addReminder,
    toggleReminder,
    removeReminder,
    restoreVisitScene,
    handleForgetMemory,
  } = useMunde();

  return (
    <ScrollView
      contentContainerStyle={layoutStyles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={layoutStyles.container}>
        <View style={layoutStyles.welcomeBlock}>
          <Text style={[layoutStyles.welcomeHeadline, isRtl && styles.textRight]}>
            Care &amp; History
          </Text>
          <Text style={[layoutStyles.disclaimerLine, isRtl && styles.textRight]}>
            {uiCopy.disclaimer}
          </Text>
        </View>

        {/* Care Reminders Section */}
        <View style={layoutStyles.glassCard}>
          <Text style={[layoutStyles.sectionTitle, isRtl && styles.textRight]}>
            Care Reminders
          </Text>

          {reminders.length === 0 ? (
            <View style={styles.emptyBlock}>
              <Text style={[layoutStyles.sectionSub, isRtl && styles.textRight]}>
                Tap the bell on any step card, or add a quick check below:
              </Text>
              <View style={styles.presetRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    addReminder({
                      icon: 'measure_bp',
                      caption: 'Recheck BP after 5 min',
                    })
                  }
                  style={({ pressed }) => [styles.presetBtn, pressed && styles.pressed]}
                >
                  <BellPlus size={20} color={MUNDE_COLORS.tealDeep} />
                  <Text style={styles.presetBtnText}>Recheck BP (5 min)</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    addReminder({
                      icon: 'water',
                      caption: 'Drink a glass of water',
                    })
                  }
                  style={({ pressed }) => [styles.presetBtn, pressed && styles.pressed]}
                >
                  <BellPlus size={20} color={MUNDE_COLORS.tealDeep} />
                  <Text style={styles.presetBtnText}>Drink water</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.listStack}>
              {reminders.map((rem) => (
                <View
                  key={rem.id}
                  style={[styles.reminderRow, isRtl && layoutStyles.headerRowRtl]}
                >
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: rem.completed }}
                    accessibilityLabel={`Mark ${rem.title} complete`}
                    onPress={() => toggleReminder(rem.id, !rem.completed)}
                    style={({ pressed }) => [
                      styles.checkBtn,
                      rem.completed && styles.checkBtnDone,
                      pressed && styles.pressed,
                    ]}
                  >
                    {rem.completed && <Check size={22} color="#FFFFFF" />}
                  </Pressable>

                  <View style={styles.remIconBox}>
                    <StepIcon icon={(rem.icon as StepIconType) || 'doctor'} size={30} />
                  </View>

                  <View style={styles.remInfo}>
                    <Text
                      style={[
                        styles.remTitle,
                        rem.completed && styles.remTitleDone,
                        isRtl && styles.textRight,
                      ]}
                    >
                      {rem.title}
                    </Text>
                    <Text style={[styles.remMeta, isRtl && styles.textRight]}>
                      {rem.scheduleLabel}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${rem.title}`}
                    onPress={() => removeReminder(rem.id)}
                    style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
                  >
                    <Trash2 size={20} color={MUNDE_COLORS.coralDeep} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Recent Health Visits History */}
        <View style={layoutStyles.glassCard}>
          <View style={[styles.sectionHeadRow, isRtl && layoutStyles.headerRowRtl]}>
            <Text style={[layoutStyles.sectionTitle, isRtl && styles.textRight]}>
              Recent Health Checks
            </Text>
            {visits.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={uiCopy.forget}
                onPress={() => void handleForgetMemory()}
                style={({ pressed }) => [layoutStyles.forgetBtn, pressed && styles.pressed]}
              >
                <Text style={layoutStyles.forgetBtnText}>{uiCopy.forget}</Text>
              </Pressable>
            )}
          </View>

          {visits.length === 0 ? (
            <Text style={[layoutStyles.sectionSub, isRtl && styles.textRight]}>
              Your past checks with Munde will appear here.
            </Text>
          ) : (
            <View style={styles.listStack}>
              {visits.map((visit, idx) => (
                <Pressable
                  key={visit.id ?? idx}
                  accessibilityRole="button"
                  onPress={() => restoreVisitScene(visit)}
                  style={({ pressed }) => [
                    styles.visitCard,
                    isRtl && layoutStyles.headerRowRtl,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.visitInfo}>
                    <Text style={[styles.visitTitle, isRtl && styles.textRight]}>
                      {visit.complaint}
                      {visit.reading ? ` · ${visit.reading}` : ''}
                    </Text>
                    {visit.causeCaption ? (
                      <Text style={[styles.visitCause, isRtl && styles.textRight]}>
                        {visit.causeCaption}
                      </Text>
                    ) : null}
                    <View style={[styles.timeRow, isRtl && layoutStyles.headerRowRtl]}>
                      <Clock size={15} color={MUNDE_COLORS.inkMuted} />
                      <Text style={styles.visitTime}>{formatShortTime(visit.createdAt)}</Text>
                    </View>
                  </View>

                  <View style={styles.reopenBadge}>
                    <RotateCcw size={20} color={MUNDE_COLORS.tealDeep} />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  textRight: {
    textAlign: 'right',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
  syncCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    padding: 18,
    borderRadius: 24,
    backgroundColor: MUNDE_COLORS.surfaceGlass,
    borderWidth: 1,
    borderColor: 'rgba(21, 102, 94, 0.25)',
  },
  syncTextWrap: {
    flex: 1,
    minWidth: 200,
    gap: 4,
  },
  syncTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: MUNDE_COLORS.ink,
    fontFamily: FONT_FAMILY,
  },
  syncSub: {
    fontSize: 16,
    fontWeight: '500',
    color: MUNDE_COLORS.inkMuted,
    fontFamily: FONT_FAMILY,
  },
  syncBtn: {
    minHeight: 50,
    paddingHorizontal: 20,
    borderRadius: 18,
    backgroundColor: MUNDE_COLORS.teal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncBtnText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY,
  },
  emptyBlock: {
    gap: 12,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  presetBtn: {
    minHeight: 50,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: MUNDE_COLORS.tealSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  presetBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: MUNDE_COLORS.tealDeep,
    fontFamily: FONT_FAMILY,
  },
  listStack: {
    gap: 12,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 22,
    backgroundColor: MUNDE_COLORS.surfaceSolid,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
  },
  checkBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: MUNDE_COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkBtnDone: {
    backgroundColor: MUNDE_COLORS.teal,
  },
  remIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: MUNDE_COLORS.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remInfo: {
    flex: 1,
    gap: 2,
  },
  remTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: MUNDE_COLORS.ink,
    fontFamily: FONT_FAMILY,
  },
  remTitleDone: {
    textDecorationLine: 'line-through',
    color: MUNDE_COLORS.inkMuted,
  },
  remMeta: {
    fontSize: 15,
    fontWeight: '600',
    color: MUNDE_COLORS.inkMuted,
    fontFamily: FONT_FAMILY,
  },
  deleteBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: MUNDE_COLORS.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  visitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderRadius: 22,
    backgroundColor: MUNDE_COLORS.surfaceSolid,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
  },
  visitInfo: {
    flex: 1,
    gap: 4,
  },
  visitTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: MUNDE_COLORS.ink,
    fontFamily: FONT_FAMILY,
  },
  visitCause: {
    fontSize: 17,
    fontWeight: '700',
    color: MUNDE_COLORS.coral,
    fontFamily: FONT_FAMILY,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  visitTime: {
    fontSize: 15,
    fontWeight: '600',
    color: MUNDE_COLORS.inkMuted,
    fontFamily: FONT_FAMILY,
  },
  reopenBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: MUNDE_COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
