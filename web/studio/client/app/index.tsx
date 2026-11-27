import {
  ChevronDown,
  Globe,
  RotateCcw,
  Stethoscope,
} from 'lucide-react';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { DEMO_SCENARIOS, SUPPORTED_LANGUAGES } from '../../src/lib/lexicon';
import { BodyCanvasRN } from '../components/BodyCanvasRN';
import { SpokenDiagram } from '../components/SpokenDiagram';
import { StepCardsRN } from '../components/StepCardsRN';
import { useMunde } from '../context/MundeContext';
import { FONT_FAMILY, layoutStyles, MUNDE_COLORS } from '../theme/styles';

const GREETING_WORD: Record<string, string> = {
  hi: 'Namaste',
  ta: 'வணக்கம்',
  es: 'Hola',
  ar: 'مرحباً',
  ur: 'السلام علیکم',
  en: 'Namaste',
};

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;

  const {
    phase,
    langCode,
    setLangCode,
    langOption,
    uiCopy,
    isRtl,
    scene,
    liveUserLine,
    mundeCaption, spokenCue,
    voiceLevel,
    errorBanner,
    user, input, setInput, sendText, callActive, mode,
    latestMemory,
    handleBodyRegionTap,
    handleForgetMemory,
    handleResetSession,
    runDemoScenario,
    addReminder,
  } = useMunde();

  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const baseLang = langCode.split('-')[0];
  const greetingPrefix = GREETING_WORD[baseLang] || GREETING_WORD.hi;
  const firstName = user?.displayName?.split(' ')[0] || '';
  const welcomeTitle = firstName
    ? `${greetingPrefix}, ${firstName}`
    : (langCode==='en' ? 'What’s bothering you?' : 'क्या तकलीफ़ है?');

  const isListening = phase === 'listening';
  const isThinking = phase === 'thinking';
  const isSpeaking = phase === 'speaking';
  const isHome = phase === 'home';

  const statusText = phase === 'connecting' ? (langCode==='en' ? 'Connecting to Munde…' : 'मुंडे से जुड़ रहे हैं…') : isListening
    ? uiCopy.listening
    : isThinking
      ? uiCopy.thinking
      : isSpeaking
        ? uiCopy.speaking
        : (phase==='home' ? (langCode==='en' ? 'Microphone off' : 'माइक बंद') : uiCopy.tagline);

  return (
    <ScrollView
      contentContainerStyle={layoutStyles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={layoutStyles.container}>
        {/* Minimal Luxury Top Header */}
        <View style={[layoutStyles.headerRow, isRtl && layoutStyles.headerRowRtl]}>
          <View style={[layoutStyles.brandLockup, isRtl && layoutStyles.headerRowRtl]}>
            <View style={layoutStyles.brandMark}>
              <Stethoscope size={20} color="#FFFFFF" strokeWidth={2.2} />
            </View>
            <Text style={layoutStyles.brandTitle}>Munde AI</Text>
          </View>

          <View style={[layoutStyles.headerActions, isRtl && layoutStyles.headerRowRtl]}>
            {!isHome && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reset session"
                onPress={handleResetSession}
                style={({ pressed }) => [
                  layoutStyles.circleIconBtn,
                  pressed && styles.pressed,
                ]}
              >
                <RotateCcw size={18} color={MUNDE_COLORS.ink} />
              </Pressable>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Change language, currently ${langOption.label}`}
              onPress={() => setLangMenuOpen((prev) => !prev)}
              style={({ pressed }) => [
                layoutStyles.langPillBtn,
                pressed && styles.pressed,
              ]}
            >
              <Globe size={18} color={MUNDE_COLORS.tealDeep} />
              <Text style={layoutStyles.langPillText}>{langOption.nativeLabel}</Text>
              <ChevronDown size={16} color={MUNDE_COLORS.inkMuted} />
            </Pressable>
          </View>
        </View>

        {/* Inline Quick Language Tray */}
        {langMenuOpen && (
          <View style={styles.langTray}>
            {SUPPORTED_LANGUAGES.map((opt) => {
              const selected = opt.code === langCode;
              return (
                <Pressable
                  key={opt.code}
                  accessibilityRole="button"
                  onPress={() => {
                    setLangCode(opt.code);
                    setLangMenuOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.langChip,
                    selected && styles.langChipSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.langChipText,
                      selected && styles.langChipTextSelected,
                    ]}
                  >
                    {opt.nativeLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Quiet Remembered Context Strip */}
        {latestMemory && (
          <View style={[layoutStyles.memoryBar, isRtl && layoutStyles.headerRowRtl]}>
            <Text style={[layoutStyles.memoryText, isRtl && styles.textRight]}>
              {uiCopy.mundeRemembers} · {latestMemory.complaint}
              {latestMemory.reading ? ` · ${latestMemory.reading}` : ''}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={uiCopy.forget}
              onPress={() => void handleForgetMemory()}
              style={({ pressed }) => [layoutStyles.forgetBtn, pressed && styles.pressed]}
            >
              <Text style={layoutStyles.forgetBtnText}>{uiCopy.forget}</Text>
            </Pressable>
          </View>
        )}

        {/* Main Gallery Stage: Sculptural Body Sanctuary + Unboxed Editorial Voice Stage */}
        <View style={isDesktop ? layoutStyles.mainGridDesktop : layoutStyles.mainGridMobile}>
          {/* Left: Gallery-Grade Pearlescent Body Sanctuary */}
          <View style={isDesktop ? layoutStyles.leftColumn : undefined}>
            <View style={layoutStyles.heroCard}>
              <BodyCanvasRN
                regions={scene.regions}
                focus={scene.focus}
                effect={scene.effect}
                effectLevel={scene.effectLevel}
                reading={scene.reading}
                askBodyTap={scene.askBodyTap}
                askBodyTapCaption={scene.causeCaption || uiCopy.tapBodyPrompt}
                isSpeaking={isSpeaking}
                isListening={isListening}
                onRegionTap={handleBodyRegionTap}
              />
              {callActive && isSpeaking && !scene.redFlag && spokenCue && <SpokenDiagram key={spokenCue[0]} topic={spokenCue} lang={langCode}/>}
            </View>
          </View>

          {/* Right: Serene Editorial Typography & Porcelain Step Cards */}
          <View style={isDesktop ? layoutStyles.rightColumn : styles.mobileRightCol}>
            {/* Editorial Headline & Safety Note (when idle or greeting) */}
            <View style={layoutStyles.welcomeBlock}>
              <Text
                style={[
                  layoutStyles.welcomeHeadline,
                  Boolean(scene.causeCaption) && { color: MUNDE_COLORS.coral },
                  isRtl && styles.textRight,
                ]}
              >
                {scene.causeCaption ? scene.causeCaption : welcomeTitle}
              </Text>
              <Text style={[layoutStyles.disclaimerLine, isRtl && styles.textRight]}>
                {uiCopy.disclaimer}
              </Text>
            </View>

            <View style={styles.hairlineDivider} />

            {/* Unboxed Live Voice & Caption Stage */}
            <View style={layoutStyles.captionCard}>
              <View style={[layoutStyles.statusRow, isRtl && layoutStyles.headerRowRtl]}>
                <Text
                  style={[
                    layoutStyles.statusLabel,
                    isListening && styles.statusListening,
                  ]}
                >
                  {statusText}
                </Text>

                {/* Live Acoustic Equalizer (Listening = mic reactive, Speaking = smooth harmonic wave) */}
                {(isListening || isSpeaking) && (
                  <View style={styles.voiceBars}>
                    {[0.42, 0.78, 1, 0.7, 0.45].map((mult, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.voiceBar,
                          isListening ? styles.voiceBarListening : styles.voiceBarSpeaking,
                          isListening
                            ? { height: Math.max(8, Math.min(26, 8 + voiceLevel * 22 * mult)) }
                            : ({
                                height: 18 + (idx % 2) * 6,
                                animationName: 'mundeWaveSpeak',
                                animationDuration: `${0.75 + idx * 0.12}s`,
                                animationDelay: `${idx * 0.1}s`,
                                animationIterationCount: 'infinite',
                                animationTimingFunction: 'ease-in-out',
                              } as Record<string, unknown>),
                        ]}
                      />
                    ))}
                  </View>
                )}
              </View>

              {/* Live Interim Speech Transcript */}
              {liveUserLine ? (
                <Text style={[layoutStyles.liveTranscriptText, isRtl && styles.textRight]}>
                  “{liveUserLine}”
                </Text>
              ) : null}

              {/* Single Active Spoken Sentence or Calm Tap Invitation */}
              {mundeCaption ? (
                <Text style={[layoutStyles.spokenCaption, isRtl && styles.textRight]}>
                  {mundeCaption}
                </Text>
              ) : !liveUserLine ? (
                <Text style={[styles.idlePromptText, isRtl && styles.textRight]}>
                  {mode==='demo' ? 'Try a question in the local demo.' : (mode==='voice' ? 'Your microphone streams to Munde during the call.' : 'Speak or type. Your words are sent to Munde for a reply.')}
                </Text>
              ) : null}

              {errorBanner ? (
                <View style={layoutStyles.errorCard} accessibilityRole="alert">
                  <Text style={[layoutStyles.errorText, isRtl && styles.textRight]}>
                    {errorBanner}
                  </Text>
                </View>
              ) : null}
            </View>

            <form className="message-form" onSubmit={e=>{e.preventDefault();void sendText(input);}}>
              <input aria-label="Your health question" maxLength={400} value={input} onChange={e=>setInput(e.target.value)} placeholder="Type or dictate a question" />
              <button disabled={!input.trim()}>Send</button>
            </form>
            {callActive && <button className="end-call" onClick={handleResetSession}>End call</button>}
            {/* Porcelain Solution Steps */}
            <StepCardsRN steps={scene.steps} onSaveReminder={addReminder} />

            {/* Clean Segmented Quick Scenarios Bar */}
            <View style={styles.quickSection}><Text style={layoutStyles.disclaimerLine}>Try a sample</Text>
              <View style={[styles.quickStrip, isRtl && layoutStyles.headerRowRtl]}>
                {DEMO_SCENARIOS.map((scenario) => {
                  const isAlert = scenario.id === 'chest';
                  return (
                    <Pressable
                      key={scenario.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Try ${scenario.label}`}
                      onPress={() => runDemoScenario(scenario)}
                      style={({ pressed }) => [
                        styles.quickBtn,
                        isAlert && styles.quickBtnAlert,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.quickBtnText,
                          isAlert && styles.quickBtnTextAlert,
                        ]}
                        numberOfLines={1}
                      >
                        {scenario.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
  textRight: {
    textAlign: 'right',
  },
  hairlineDivider: {
    height: 1,
    width: '100%',
    backgroundColor: MUNDE_COLORS.borderHairline,
  },
  langTray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 16,
    borderRadius: 24,
    backgroundColor: MUNDE_COLORS.surfaceGlassStrong,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
    shadowColor: '#0A221B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
  },
  langChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: MUNDE_COLORS.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langChipSelected: {
    backgroundColor: MUNDE_COLORS.tealDeep,
  },
  langChipText: {
    fontSize: 16,
    fontWeight: '700',
    color: MUNDE_COLORS.ink,
    fontFamily: FONT_FAMILY,
  },
  langChipTextSelected: {
    color: '#FFFFFF',
  },
  mobileRightCol: {
    gap: 20,
  },
  statusListening: {
    color: MUNDE_COLORS.coral,
  },
  voiceBars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 26,
  },
  voiceBar: {
    width: 4,
    borderRadius: 2,
  },
  voiceBarListening: {
    backgroundColor: MUNDE_COLORS.coral,
  },
  voiceBarSpeaking: {
    backgroundColor: MUNDE_COLORS.teal,
  },
  idlePromptText: {
    fontSize: 23,
    lineHeight: 33,
    fontWeight: '500',
    color: MUNDE_COLORS.inkMuted,
    fontFamily: FONT_FAMILY,
  },
  quickSection: {
    paddingTop: 6,
  },
  quickStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: MUNDE_COLORS.surfaceGlassStrong,
    borderWidth: 1,
    borderColor: MUNDE_COLORS.borderHairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBtnAlert: {
    backgroundColor: MUNDE_COLORS.coralSoft,
    borderColor: 'rgba(210, 78, 55, 0.24)',
  },
  quickBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: MUNDE_COLORS.tealDeep,
    fontFamily: FONT_FAMILY,
  },
  quickBtnTextAlert: {
    color: MUNDE_COLORS.coralDeep,
  },
});
