import { BellPlus, Check } from 'lucide-react';
import { useEffect,useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {loadCatalog,stepPicture} from '../../src/lib/beat-assets';
import type { StepItem } from '../../src/types/munde';
import { FONT_FAMILY, MUNDE_COLORS } from '../theme/styles';

interface StepCardsRNProps {
  steps: StepItem[];
  beat?: {show: Array<{t:string,items?:string[],mode?:string}>};
  reminders: Array<{title:string}>;
  en: boolean;
  onSaveReminder?: (step: StepItem) => void;
}

export function StepCardsRN({ steps, beat, reminders, en, onSaveReminder }: StepCardsRNProps) {


  const [catalog,setCatalog]=useState(null);
  useEffect(()=>{let active=true;loadCatalog().then(entries=>{if(active)setCatalog(entries);});return ()=>{active=false;};},[]);
  if (steps.length === 0) return null;

  return (
    <View style={styles.grid} accessibilityLabel="Suggested next steps">
      {steps.map((step, index) => {
        const key = `${step.icon}-${step.caption}-${index}`;
        const isSaved = reminders.some(r=>r.title===step.caption);

        const entry=stepPicture(catalog,step);
        const group=entry && beat?.show.find(g=>g.t==='cards' && g.items?.includes(entry.id));
        const avoid=(group?.mode || step.mode || entry?.kind)==='avoid';
        return (
          <View key={key} style={styles.card}>
            <View style={styles.iconBox}>
              {entry ? <span className={'reminder-picture'+(avoid?' crossed':'')} data-care-picture={entry.id}>
                <img src={new URL(entry.file,document.baseURI).href} alt="" width="42" height="42"/></span>
                : null}
            </View>
            <Text style={styles.caption}>{step.caption}</Text>
            {onSaveReminder && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={(isSaved?(en?'Reminder saved for ':'रिमाइंडर सहेजा गया '):(en?'Set reminder for ':'रिमाइंडर जोड़ें '))+step.caption}
                disabled={isSaved}
                onPress={() => {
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
