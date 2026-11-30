
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StudioHeader } from '../components/StudioHeader';
import { RedFlagOverlayRN } from '../components/RedFlagOverlayRN';
import { MundeProvider, useMunde } from '../context/MundeContext';
import { FONT_FAMILY, layoutStyles, MUNDE_COLORS } from '../theme/styles';
import CareScreen from './care';
import ExploreScreen from './explore';
import HomeScreen from './index';
import ProfileScreen from './profile';

function ActiveRouteContent() {
  const {
    route,
    navigate,
    phase,
    uiLang,
    langOption,
    uiCopy,
    isRtl,
    scene,
    mode,
    redFlagSpoken,
    callActive,
    toastMessage,
    handleTalkToMunde,

    dismissRedFlag,
  } = useMunde();

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
      document.documentElement.lang = uiLang==='en'?'en':'hi';
    }
  }, [isRtl, uiLang]);

  const handleCenterMicPress = () => {
    if (route !== '/') {
      navigate('/');
    }
    void handleTalkToMunde();
  };

  const micLabel = callActive ? (langOption.code === 'en' ? 'End call' : 'कॉल समाप्त') : uiCopy.tapToSpeak;

  const renderScreen = () => {
    switch (route) {
      case '/explore':
        return <ExploreScreen />;
      case '/care':
        return <CareScreen />;
      case '/profile':
        return <ProfileScreen />;
      case '/':
      default:
        return <HomeScreen />;
    }
  };

  return (
    <div className="studio-shell"><StudioHeader/>
      {mode === 'demo' && <div className="demo-banner">No keys needed — Live talk runs through Munde’s own server (see README)</div>}
      <div className={route==='/'?'studio-route':'studio-subroute'} key={route}>{renderScreen()}</div>

      {/* Subtle Toast Notification */}
      {toastMessage ? (
        <View style={styles.toastWrap} pointerEvents="none">
          <View style={styles.toastPill}>
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        </View>
      ) : null}

      {/* Global Emergency / Crisis Helpline Full-Screen Override */}
      {scene.redFlag && (
        <RedFlagOverlayRN
          message={scene.redFlag.message}
          number={scene.redFlag.number}
          helplineType={scene.redFlag.helpline_type}
          helplineName={scene.redFlag.helpline_name}
          spokenLine={redFlagSpoken}
          language={langOption.code}
          callLabel={
            scene.redFlag.helpline_type === 'suicide'
              ? uiCopy.helplineCall
              : uiCopy.callNow
          }
          backLabel={uiCopy.imSafeBack}
          isRtl={isRtl}
          onDismiss={dismissRedFlag}
        />
      )}
    </div>
  );
}

export default function RootLayout() {
  return <MundeProvider><ActiveRouteContent /></MundeProvider>;
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'fixed' as unknown as 'absolute',
    top: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 60,
    paddingHorizontal: 16,
  },
  toastPill: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: MUNDE_COLORS.ink,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  toastText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY,
  },
});
