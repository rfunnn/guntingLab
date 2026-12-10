import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Animated, TouchableOpacity,
  Dimensions, StatusBar, Modal, Pressable, Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { playSwoosh, playClick } from '../lib/sounds';
import {
  VoiceGender, getVoiceGender, loadVoiceGender, setVoiceGender, speakRobot,
} from '../lib/voice';
import { RootStackParamList } from '../App';
import {
  ShopLicense, formatExpiry, getShop, onLicenseChange, renewalWarning, signOut, SUPPORT_WHATSAPP,
} from '../lib/license';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Home'>;
};

const { width, height } = Dimensions.get('window');

// Fallback for dev builds without a licence; the real name comes from the licence.
const FALLBACK_BARBER = process.env.EXPO_PUBLIC_BARBER_NAME ?? 'Your Barber';

const linesFor = (barber: string) => [
  `Hi, welcome to ${barber}!`,
  "I'm your virtual hairstylist assistant.",
  "I'll help you find haircuts that suit you.",
  "Feel free to tap anywhere to get started.",
];

export default function HomeScreen({ navigation }: Props) {
  const floatAnim   = useRef(new Animated.Value(0)).current;
  const glowAnim    = useRef(new Animated.Value(0.4)).current;
  const leftBlink   = useRef(new Animated.Value(1)).current;
  const rightBlink  = useRef(new Animated.Value(1)).current;
  const mouthScale  = useRef(new Animated.Value(0.15)).current;
  const scanAnim    = useRef(new Animated.Value(0)).current;

  const active      = useRef(true);
  const nextLineTid = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [lineIndex,  setLineIndex]  = useState(0);
  const [restartKey, setRestartKey] = useState(0); // increments each time screen focuses
  const [caption, setCaption]       = useState('');
  const [typing, setTyping]         = useState(false);

  const [voice, setVoice]           = useState<VoiceGender>(getVoiceGender());
  const [prefLoaded, setPrefLoaded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Shop licence: name for the greeting, expiry for the warning banner.
  const [shop, setShop] = useState<ShopLicense | null>(getShop());
  useEffect(() => onLicenseChange(setShop), []);
  const LINES = linesFor(shop?.name || FALLBACK_BARBER);
  const warning = renewalWarning(shop);

  async function changeCode() {
    playClick();
    setSettingsOpen(false);
    Speech.stop();
    await signOut();
    navigation.reset({ index: 0, routes: [{ name: 'Activation' }] });
  }

  // Load saved voice preference before the intro speaks
  useEffect(() => {
    loadVoiceGender().then(g => { setVoice(g); setPrefLoaded(true); });
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      // Screen came into focus — restart robot from line 0
      active.current = true;
      setLineIndex(0);
      setRestartKey(k => k + 1);
      return () => {
        // Screen lost focus — kill speech and pending timer immediately
        active.current = false;
        if (nextLineTid.current) clearTimeout(nextLineTid.current);
        Speech.stop();
      };
    }, []),
  );

  // Float
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -14, duration: 2000, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0,   duration: 2000, useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  // Glow pulse
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1,   duration: 1400, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.3, duration: 1400, useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  // Scan line
  useEffect(() => {
    Animated.loop(
      Animated.timing(scanAnim, { toValue: 1, duration: 2800, useNativeDriver: true }),
    ).start();
  }, []);

  // Random eye blink
  useEffect(() => {
    let alive = true;
    const scheduleBlink = () => {
      const delay = 2000 + Math.random() * 3500;
      setTimeout(() => {
        if (!alive) return;
        const blink = (v: Animated.Value) =>
          Animated.sequence([
            Animated.timing(v, { toValue: 0.05, duration: 70, useNativeDriver: true }),
            Animated.timing(v, { toValue: 1,    duration: 70, useNativeDriver: true }),
          ]);
        Animated.parallel([blink(leftBlink), blink(rightBlink)]).start();
        scheduleBlink();
      }, delay);
    };
    scheduleBlink();
    return () => { alive = false; };
  }, []);

  // Typewriter + mouth + voice
  useEffect(() => {
    if (!prefLoaded) return; // wait for saved voice before speaking
    const line = LINES[lineIndex];
    setCaption('');
    setTyping(true);

    // Organic "talking" mouth: each syllable opens to a random height for a
    // random short beat, chained recursively so it never repeats the same
    // cadence — looks like real speech rather than a stiff metronome.
    let talking = true;
    const animateMouth = () => {
      if (!talking) return;
      Animated.timing(mouthScale, {
        toValue: 0.25 + Math.random() * 0.75, // 0.25–1.0 open
        duration: 70 + Math.random() * 90,     // 70–160 ms per beat
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && talking) animateMouth();
      });
    };
    animateMouth();

    const closeMouth = () => {
      talking = false;
      Animated.timing(mouthScale, { toValue: 0.12, duration: 120, useNativeDriver: true }).start();
    };

    // Speak the line in the selected robot voice (only if screen is focused)
    Speech.stop();
    if (active.current) {
      speakRobot(line);
    }

    let i = 0;
    const iv = setInterval(() => {
      i++;
      setCaption(line.slice(0, i));
      if (i >= line.length) {
        clearInterval(iv);
        closeMouth();
        setTyping(false);
        nextLineTid.current = setTimeout(() => {
          if (active.current) setLineIndex(p => (p + 1) % LINES.length);
        }, 2400);
      }
    }, 42);

    return () => {
      clearInterval(iv);
      if (nextLineTid.current) clearTimeout(nextLineTid.current);
      talking = false;
      Speech.stop();
    };
  }, [lineIndex, restartKey, prefLoaded]);

  function chooseVoice(g: VoiceGender) {
    playClick();
    setVoiceGender(g);   // persist + update module preset
    setVoice(g);         // update UI selection
    setSettingsOpen(false);
    // Replay the intro from the top so the new voice is previewed immediately
    Speech.stop();
    setLineIndex(0);
    setRestartKey(k => k + 1);
  }

  const scanTranslate = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-160, 160],
  });

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={1}
      onPress={() => { Speech.stop(); playSwoosh(); navigation.navigate('Upload'); }}
    >
      <StatusBar barStyle="light-content" backgroundColor="#06060F" />

      <LinearGradient
        colors={['#06060F', '#0D0620', '#06060F']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Settings button — tapping it won't trigger the screen's navigate */}
      <TouchableOpacity
        style={styles.settingsBtn}
        onPress={() => { playClick(); setSettingsOpen(true); }}
        activeOpacity={0.8}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Text style={styles.settingsIcon}>⚙︎</Text>
      </TouchableOpacity>

      {/* Renewal warning — tapping it opens WhatsApp instead of starting */}
      {warning && (
        <TouchableOpacity
          style={styles.warnBanner}
          activeOpacity={0.85}
          onPress={() => Linking.openURL(
            `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`Hi GuntingLab, saya nak perbaharui pakej untuk ${shop?.name ?? 'kedai saya'}.`)}`,
          )}
        >
          <Text style={styles.warnText}>⚠︎ {warning}</Text>
          <Text style={styles.warnLink}>Perbaharui melalui WhatsApp →</Text>
        </TouchableOpacity>
      )}

      {/* Grid lines */}
      {Array.from({ length: 10 }).map((_, i) => (
        <View key={i} style={[styles.gridH, { top: (height / 10) * i }]} />
      ))}
      {Array.from({ length: 7 }).map((_, i) => (
        <View key={i} style={[styles.gridV, { left: (width / 7) * i }]} />
      ))}

      {/* Center area — robot + bubble */}
      <View style={styles.centerArea}>
      {/* Robot */}
      <Animated.View style={[styles.robotWrap, { transform: [{ translateY: floatAnim }] }]}>

        {/* Outer glow ring */}
        <Animated.View style={[styles.outerRing, { opacity: glowAnim }]} />

        {/* Antenna */}
        <View style={styles.antennaWrap}>
          <View style={styles.antennaStick} />
          <Animated.View style={[styles.antennaBulb, { opacity: glowAnim }]} />
        </View>

        {/* Head */}
        <LinearGradient
          colors={['#252538', '#1A1A2E', '#111120']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.head}
        >
          {/* Top highlight strip */}
          <LinearGradient
            colors={['rgba(167,139,250,0.25)', 'transparent']}
            style={styles.headHighlight}
          />

          {/* Scan line */}
          <Animated.View
            style={[styles.scanLine, { transform: [{ translateY: scanTranslate }] }]}
            pointerEvents="none"
          />

          {/* Face plate */}
          <LinearGradient
            colors={['#1C1C30', '#12121E']}
            style={styles.facePlate}
          >
            {/* Eyes */}
            <View style={styles.eyeRow}>
              <View style={styles.eyeSocket}>
                <Animated.View style={[styles.eyePupil, { transform: [{ scaleY: leftBlink }] }]}>
                  <LinearGradient colors={['#C4B5FD', '#7C3AED', '#4C1D95']} style={StyleSheet.absoluteFillObject} />
                  <View style={styles.eyeShine} />
                </Animated.View>
              </View>
              <View style={styles.eyeSocket}>
                <Animated.View style={[styles.eyePupil, { transform: [{ scaleY: rightBlink }] }]}>
                  <LinearGradient colors={['#C4B5FD', '#7C3AED', '#4C1D95']} style={StyleSheet.absoluteFillObject} />
                  <View style={styles.eyeShine} />
                </Animated.View>
              </View>
            </View>

            {/* Nose */}
            <View style={styles.noseRow}>
              <View style={styles.noseDot} />
              <View style={styles.noseDot} />
            </View>

            {/* Mouth */}
            <View style={styles.mouthTrack}>
              <Animated.View style={[styles.mouth, { transform: [{ scaleY: mouthScale }] }]}>
                <LinearGradient
                  colors={['#7C3AED', '#4C1D95']}
                  style={StyleSheet.absoluteFillObject}
                />
              </Animated.View>
            </View>
          </LinearGradient>

          {/* Side vents */}
          <View style={[styles.ventPanel, styles.ventLeft]}>
            {[0, 1, 2, 3].map(i => <View key={i} style={styles.ventSlot} />)}
          </View>
          <View style={[styles.ventPanel, styles.ventRight]}>
            {[0, 1, 2, 3].map(i => <View key={i} style={styles.ventSlot} />)}
          </View>

          {/* Bottom rivets */}
          <View style={styles.rivetRow}>
            {[0, 1, 2].map(i => <View key={i} style={styles.rivet} />)}
          </View>
        </LinearGradient>

        {/* Neck */}
        <View style={styles.neck}>
          <View style={styles.neckStripe} />
          <View style={styles.neckStripe} />
        </View>

        {/* Speaker bar */}
        <View style={styles.speakerWrap}>
          {[6, 10, 14, 10, 8, 12, 6].map((h, i) => (
            <Animated.View
              key={i}
              style={[
                styles.speakerBar,
                { height: typing ? h + (i % 2) * 4 : 4, opacity: typing ? glowAnim : 0.25 },
              ]}
            />
          ))}
        </View>
      </Animated.View>

      {/* Caption bubble */}
      <View style={styles.bubbleWrap}>
        <View style={styles.bubbleArrow} />
        <View style={styles.bubble}>
          <Text style={styles.bubbleText}>
            {caption}
            <Text style={styles.cursor}> |</Text>
          </Text>
        </View>
      </View>

    </View>{/* end centerArea */}

      {/* Bottom hint — pinned absolutely */}
      <View style={styles.bottomWrap}>
        <Animated.View style={{ opacity: glowAnim }}>
          <Text style={styles.tapText}>— Tap anywhere to start —</Text>
        </Animated.View>
        <Text style={styles.tagline}>77 hairstyles · 360° view · AI face swap</Text>
      </View>

      {/* Voice settings modal */}
      <Modal
        visible={settingsOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSettingsOpen(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setSettingsOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Assistant Voice</Text>
            <Text style={styles.modalSub}>Choose how your hairstylist sounds</Text>

            {([
              { key: 'man',   icon: '👨', label: 'Man',   desc: 'Deeper tone' },
              { key: 'woman', icon: '👩', label: 'Woman', desc: 'Higher tone' },
            ] as const).map(opt => {
              const selected = voice === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.voiceOpt, selected && styles.voiceOptOn]}
                  onPress={() => chooseVoice(opt.key)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.voiceIconWrap, selected && styles.voiceIconWrapOn]}>
                    <Text style={styles.voiceIcon}>{opt.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.voiceLabel}>{opt.label}</Text>
                    <Text style={styles.voiceDesc}>{opt.desc}</Text>
                  </View>
                  <View style={[styles.radio, selected && styles.radioOn]}>
                    {selected && <View style={styles.radioDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}

            {/* Licence */}
            <View style={styles.licBox}>
              <Text style={styles.licLabel}>LESEN KEDAI</Text>
              <Text style={styles.licName}>{shop?.name ?? 'Belum diaktifkan'}</Text>
              {shop && (
                <Text style={styles.licMeta}>
                  {shop.plan_label} · tamat {formatExpiry(shop.expires_at)}
                  {shop.status === 'active' ? ` (${shop.days_left} hari lagi)` : ''}
                </Text>
              )}
              <TouchableOpacity onPress={changeCode} activeOpacity={0.8} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.licChange}>Tukar kod lesen</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => { playClick(); setSettingsOpen(false); }}
              activeOpacity={0.85}
            >
              <Text style={styles.modalCloseText}>Done</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </TouchableOpacity>
  );
}

const HEAD_W  = width * 0.56;
const HEAD_H  = HEAD_W * 0.88;
const PLATE_W = HEAD_W * 0.68;
const PLATE_H = HEAD_H * 0.72;
const EYE_S   = HEAD_W * 0.17;

const styles = StyleSheet.create({
  container: { flex: 1 },

  settingsBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(20,14,40,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  settingsIcon: { fontSize: 22, color: '#C4B5FD' },

  gridH: {
    position: 'absolute', left: 0, right: 0,
    height: 1, backgroundColor: 'rgba(124,58,237,0.06)',
  },
  gridV: {
    position: 'absolute', top: 0, bottom: 0,
    width: 1, backgroundColor: 'rgba(124,58,237,0.06)',
  },

  centerArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  robotWrap: {
    alignItems: 'center',
  },

  outerRing: {
    position: 'absolute',
    width: HEAD_W + 48,
    height: HEAD_H + 48,
    borderRadius: (HEAD_W + 48) * 0.22,
    borderWidth: 1.5,
    borderColor: 'rgba(124,58,237,0.6)',
    top: 28,
  },

  antennaWrap: { alignItems: 'center', marginBottom: -2 },
  antennaStick: {
    width: 4, height: 28,
    backgroundColor: '#3A3A56',
    borderRadius: 2,
  },
  antennaBulb: {
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: '#7C3AED',
    marginTop: -6,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 8,
  },

  head: {
    width: HEAD_W,
    height: HEAD_H,
    borderRadius: HEAD_W * 0.2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.2)',
  },
  headHighlight: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: HEAD_H * 0.35,
  },
  scanLine: {
    position: 'absolute',
    left: 0, right: 0, height: 2,
    backgroundColor: 'rgba(167,139,250,0.3)',
  },

  facePlate: {
    width: PLATE_W,
    height: PLATE_H,
    borderRadius: PLATE_W * 0.12,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.3)',
  },

  eyeRow: {
    flexDirection: 'row',
    gap: PLATE_W * 0.2,
  },
  eyeSocket: {
    width: EYE_S, height: EYE_S,
    borderRadius: EYE_S / 2,
    backgroundColor: '#080812',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(124,58,237,0.5)',
  },
  eyePupil: {
    width: EYE_S * 0.72,
    height: EYE_S * 0.72,
    borderRadius: EYE_S * 0.36,
    overflow: 'hidden',
  },
  eyeShine: {
    position: 'absolute',
    top: 3, left: 3,
    width: 6, height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },

  noseRow: {
    flexDirection: 'row',
    gap: 8,
  },
  noseDot: {
    width: 5, height: 5, borderRadius: 2.5,
    backgroundColor: 'rgba(124,58,237,0.5)',
  },

  mouthTrack: {
    width: PLATE_W * 0.62,
    height: 28,
    backgroundColor: '#080812',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',   // centered — scaleY opens symmetrically
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(124,58,237,0.5)',
  },
  mouth: {
    width: '72%',
    height: 22,
    borderRadius: 6,
    overflow: 'hidden',
  },

  ventPanel: {
    position: 'absolute',
    top: HEAD_H * 0.3,
    gap: 5,
  },
  ventLeft:  { left: 8 },
  ventRight: { right: 8 },
  ventSlot: {
    width: 14, height: 4,
    backgroundColor: 'rgba(124,58,237,0.25)',
    borderRadius: 2,
  },

  rivetRow: {
    position: 'absolute',
    bottom: 10,
    flexDirection: 'row',
    gap: 16,
  },
  rivet: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: '#3A3A56',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.3)',
  },

  neck: {
    width: HEAD_W * 0.3,
    height: 20,
    backgroundColor: '#1A1A2E',
    alignItems: 'center', justifyContent: 'space-evenly',
    flexDirection: 'row',
  },
  neckStripe: {
    width: '25%', height: 8,
    backgroundColor: '#2A2A40',
    borderRadius: 2,
  },

  speakerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#111120',
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.2)',
    marginTop: 2,
    width: HEAD_W * 0.65,
    justifyContent: 'center',
  },
  speakerBar: {
    width: 4,
    backgroundColor: '#7C3AED',
    borderRadius: 2,
  },

  bubbleWrap: {
    alignItems: 'center',
    marginTop: 20,
    paddingHorizontal: 24,
    width: '100%',
  },
  bubbleArrow: {
    width: 0, height: 0,
    borderLeftWidth: 10, borderLeftColor: 'transparent',
    borderRightWidth: 10, borderRightColor: 'transparent',
    borderBottomWidth: 12, borderBottomColor: 'rgba(124,58,237,0.35)',
  },
  bubble: {
    backgroundColor: 'rgba(20,14,40,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.35)',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    minHeight: 56,
    justifyContent: 'center',
    width: width - 48,
  },
  bubbleText: {
    color: '#E8E0FF',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    fontWeight: '500',
  },
  cursor: {
    color: '#7C3AED',
    fontWeight: '800',
  },

  bottomWrap: {
    position: 'absolute',
    bottom: 44,
    left: 0, right: 0,
    alignItems: 'center',
    gap: 6,
  },
  tapText: {
    color: 'rgba(167,139,250,0.9)',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 1,
  },
  tagline: {
    color: 'rgba(100,90,140,0.7)',
    fontSize: 12,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#14101E',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.35)',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalSub: {
    color: 'rgba(167,139,250,0.8)',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  voiceOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 12,
  },
  voiceOptOn: {
    backgroundColor: 'rgba(124,58,237,0.15)',
    borderColor: 'rgba(124,58,237,0.6)',
  },
  voiceIconWrap: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  voiceIconWrapOn: { backgroundColor: 'rgba(124,58,237,0.3)' },
  voiceIcon: { fontSize: 24 },
  voiceLabel: { color: '#fff', fontSize: 16, fontWeight: '700' },
  voiceDesc: { color: 'rgba(200,190,230,0.6)', fontSize: 12, marginTop: 2 },
  radio: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  radioOn: { borderColor: '#A78BFA' },
  radioDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#A78BFA',
  },
  warnBanner: {
    position: 'absolute',
    top: 104,
    left: 20,
    right: 20,
    zIndex: 30,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,210,63,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,210,63,0.5)',
  },
  warnText: { color: '#FFD23F', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  warnLink: { color: 'rgba(255,230,150,0.8)', fontSize: 12, textAlign: 'center', marginTop: 2 },

  licBox: {
    marginTop: 4,
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
  },
  licLabel: { color: '#A78BFA', fontSize: 10, fontWeight: '700', letterSpacing: 2 },
  licName: { color: '#fff', fontSize: 16, fontWeight: '700', marginTop: 4 },
  licMeta: { color: 'rgba(200,190,230,0.6)', fontSize: 12, marginTop: 2, textAlign: 'center' },
  licChange: { color: '#A78BFA', fontSize: 13, fontWeight: '700', marginTop: 10, textDecorationLine: 'underline' },

  modalClose: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(124,58,237,0.9)',
    alignItems: 'center',
  },
  modalCloseText: { color: '#fff', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
});
