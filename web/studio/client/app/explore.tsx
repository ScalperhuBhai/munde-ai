import {
  Activity,
  Hand,
  HeartPulse,
  Languages,
  ShieldAlert,
  Thermometer,
} from 'lucide-react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DEMO_SCENARIOS, type DemoScenario } from '../../src/lib/lexicon';
import { BodyCanvasRN } from '../components/BodyCanvasRN';
import { useMunde } from '../context/MundeContext';
import { FONT_FAMILY, layoutStyles, MUNDE_COLORS } from '../theme/styles';

export default function ExploreScreen() {
  const {
    scene,
    uiCopy,
    isRtl,
    handleBodyRegionTap,
    runDemoScenario,
  } = useMunde();

  const scenarios = DEMO_SCENARIOS;

  const getScenarioIcon = (id: string) => {
    switch (id) {
      case 'bp':
        return <HeartPulse size={26} color={MUNDE_COLORS.tealDeep} />;
      case 'knee':
        return <Activity size={26} color={MUNDE_COLORS.tealDeep} />;
      case 'fever':
        return <Thermometer size={26} color="#B45309" />;
      case 'chest':
        return <ShieldAlert size={26} color={MUNDE_COLORS.coral} />;
      default:
        return <Languages size={26} color={MUNDE_COLORS.tealDeep} />;
    }
  };

  return (
    <ScrollView
      contentContainerStyle={layoutStyles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={layoutStyles.container}>
        <View style={layoutStyles.welcomeBlock}>
          <Text style={[layoutStyles.welcomeHeadline, isRtl && styles.textRight]}>
            {uiCopy.tapBodyPrompt}
          </Text>
          <Text style={[layoutStyles.disclaimerLine, isRtl && styles.textRight]}>
            {uiCopy.disclaimer}
          </Text>
        </View>

        {/* Full-Body Interactive Tap Card */}
        <View style={layoutStyles.glassCard}>
          <View style={[styles.hintRow, isRtl && layoutStyles.headerRowRtl]}>
            <Hand size={22} color={MUNDE_COLORS.teal} />
            <Text style={[styles.hintText, isRtl && styles.textRight]}>
              Tap any part of the body to ask Munde
            </Text>
          </View>

          <View style={styles.bodyFrame}>
            <BodyCanvasRN
              regions={scene.regions}
              focus="full"
              effect={scene.effect}
              effectLevel={scene.effectLevel}
              reading={scene.reading}
              askBodyTap={true}
              askBodyTapCaption={uiCopy.tapBodyPrompt}
              isSpeaking={false}
              isListening={false}
              onRegionTap={handleBodyRegionTap}
            />
          </View>
        </View>

        {/* Quick Guided Voice Scenarios */}
        <View style={layoutStyles.glassCard}>
          <Text style={[layoutStyles.sectionTitle, isRtl && styles.textRight]}>
            Try a sample
          </Text>
          <View style={styles.scenarioList}>
            {scenarios.map((item) => {
              const isEmergency = item.id === 'chest';
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => runDemoScenario(item)}
                  style={({ pressed }) => [
                    styles.scenarioBtn,
                    isEmergency && styles.scenarioBtnCoral,
                    isRtl && layoutStyles.headerRowRtl,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.scenarioIconBox,
                      isEmergency && styles.scenarioIconBoxCoral,
                    ]}
                  >
                    {getScenarioIcon(item.id)}
                  </View>
                  <View style={styles.scenarioTextWrap}>
                    <Text style={[styles.scenarioTitle, isRtl && styles.textRight]}>
                      {item.label}
                    </Text>
                    <Text
                      style={[styles.scenarioSample, isRtl && styles.textRight]}
                      numberOfLines={1}
                    >
                      “{item.finalText}”
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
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
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hintText: {
    fontSize: 20,
    fontWeight: '700',
    color: MUNDE_COLORS.tealDeep,
    fontFamily: FONT_FAMILY,
    flex: 1,
  },
  bodyFrame: {
    minHeight: 380,
    borderRadius: 24,
    backgroundColor: '#E8EFE9',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  scenarioList: {
    gap: 12,
  },
  scenarioBtn: {
    minHeight: 74,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: MUNDE_COLORS.surfaceSolid,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  scenarioBtnCoral: {
    borderColor: 'rgba(217, 85, 62, 0.35)',
    backgroundColor: '#FFF8F6',
  },
  scenarioIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: MUNDE_COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scenarioIconBoxCoral: {
    backgroundColor: MUNDE_COLORS.coralSoft,
  },
  scenarioTextWrap: {
    flex: 1,
    gap: 2,
  },
  scenarioTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: MUNDE_COLORS.ink,
    fontFamily: FONT_FAMILY,
  },
  scenarioSample: {
    fontSize: 16,
    fontWeight: '500',
    color: MUNDE_COLORS.inkMuted,
    fontFamily: FONT_FAMILY,
  },
});
