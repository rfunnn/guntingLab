import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator,
  KeyboardAvoidingView, Platform, Linking, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import {
  activate, formatExpiry, hasLicense, isLicenseError, onLicenseChange, SUPPORT_WHATSAPP,
} from '../lib/license';
import { playClick, playSwoosh } from '../lib/sounds';
import { RootStackParamList } from '../App';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Activation'>;
  route: RouteProp<RootStackParamList, 'Activation'>;
};

/** "gl7k2pqx9m" → "GL-7K2P-QX9M" while typing. */
function formatCode(raw: string): string {
  let s = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.startsWith('GL')) s = s.slice(2);
  s = s.slice(0, 8);
  if (!s) return '';
  return 'GL-' + (s.length > 4 ? `${s.slice(0, 4)}-${s.slice(4)}` : s);
}

const HEADLINES = {
  expired:   { title: 'Pakej telah tamat', body: 'Perbaharui pakej untuk terus menggunakan GuntingLab. Hubungi kami di WhatsApp, kemudian aplikasi akan berfungsi semula.' },
  suspended: { title: 'Lesen digantung', body: 'Lesen kedai ini tidak aktif buat masa ini. Sila hubungi kami di WhatsApp.' },
  invalid_token: { title: 'Sila aktifkan semula', body: 'Sesi peranti ini telah tamat. Masukkan kod lesen kedai anda sekali lagi.' },
  first:     { title: 'Aktifkan GuntingLab', body: 'Masukkan kod lesen yang kami hantar melalui WhatsApp. Anda hanya perlu buat sekali pada setiap peranti.' },
};

export default function ActivationScreen({ navigation, route }: Props) {
  const reason = route.params?.reason ?? 'first';
  const shop = route.params?.shop ?? null;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const head = HEADLINES[reason];

  // Renewed while this screen was open: App.tsx re-checks the licence when
  // the app returns to the foreground, and we continue to Home on our own.
  useEffect(() => onLicenseChange(s => {
    if (hasLicense() && s?.can_use) navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  }), [navigation]);
  const ready = code.replace(/-/g, '').length === 10;

  async function submit() {
    if (!ready || busy) return;
    playClick();
    setBusy(true);
    setError(null);
    try {
      await activate(code);
      playSwoosh();
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } catch (e) {
      if (isLicenseError(e)) {
        if (e.code === 'expired') setError('Pakej untuk kod ini telah tamat. Sila perbaharui melalui WhatsApp.');
        else if (e.code === 'suspended') setError('Lesen untuk kod ini telah digantung.');
        else setError(e.message);
      } else {
        setError('Tidak dapat mengaktifkan. Cuba lagi.');
      }
    } finally {
      setBusy(false);
    }
  }

  function openWhatsApp() {
    playClick();
    const msg = reason === 'expired' || reason === 'suspended'
      ? `Hi GuntingLab, saya nak perbaharui pakej untuk ${shop?.name ?? 'kedai saya'}.`
      : 'Hi GuntingLab, saya nak dapatkan kod lesen untuk kedai saya.';
    Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(msg)}`);
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <LinearGradient colors={['#06060F', '#0D0620', '#06060F']} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <View style={styles.pole}>
            {[0, 1, 2, 3, 4].map(i => (
              <View key={i} style={[styles.stripe, { backgroundColor: i % 2 ? '#F5F5FF' : i % 4 ? '#FF4D6D' : '#A78BFA' }]} />
            ))}
          </View>
          <Text style={styles.brandText}>Gunting<Text style={styles.brandLab}>Lab</Text></Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>{head.title}</Text>
          {shop && reason !== 'first' && (
            <View style={styles.shopBox}>
              <Text style={styles.shopName}>{shop.name}</Text>
              <Text style={styles.shopMeta}>{shop.plan_label} · tamat {formatExpiry(shop.expires_at)}</Text>
            </View>
          )}
          <Text style={styles.body}>{head.body}</Text>

          <Text style={styles.label}>KOD LESEN</Text>
          <TextInput
            style={[styles.input, error && styles.inputError]}
            value={code}
            onChangeText={t => { setCode(formatCode(t)); setError(null); }}
            placeholder="GL-XXXX-XXXX"
            placeholderTextColor="rgba(148,148,176,0.5)"
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            maxLength={12}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          {error && <Text style={styles.error}>{error}</Text>}

          <TouchableOpacity
            style={[styles.btn, !ready && styles.btnOff]}
            onPress={submit}
            disabled={!ready || busy}
            activeOpacity={0.85}
          >
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Aktifkan</Text>}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.wa} onPress={openWhatsApp} activeOpacity={0.85}>
          <Text style={styles.waText}>
            {reason === 'expired' || reason === 'suspended' ? 'Perbaharui melalui WhatsApp' : 'Tiada kod? WhatsApp kami'}
          </Text>
          <Text style={styles.waNum}>012-919 0025</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#06060F' },
  wrap: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 60, gap: 20 },

  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  pole: { width: 12, height: 40, borderRadius: 6, overflow: 'hidden', borderWidth: 1, borderColor: '#2A2A3C' },
  stripe: { flex: 1 },
  brandText: { color: '#F5F5FF', fontSize: 32, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' },
  brandLab: { color: '#A78BFA' },

  card: {
    backgroundColor: 'rgba(20,16,30,0.92)', borderRadius: 24, padding: 22,
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.35)',
  },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  shopBox: {
    marginTop: 14, padding: 12, borderRadius: 14, alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  shopName: { color: '#F5F5FF', fontSize: 16, fontWeight: '700' },
  shopMeta: { color: '#9494B0', fontSize: 12, marginTop: 2 },
  body: { color: 'rgba(200,190,230,0.75)', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 12, marginBottom: 22 },

  label: { color: '#A78BFA', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginBottom: 8 },
  input: {
    backgroundColor: '#0A0A0F', color: '#F5F5FF', borderRadius: 14, borderWidth: 1.5, borderColor: '#2A2A3C',
    paddingVertical: 14, paddingHorizontal: 16, fontSize: 24, fontWeight: '700', letterSpacing: 3, textAlign: 'center',
    fontFamily: Platform.select({ android: 'monospace', ios: 'Menlo', default: 'monospace' }),
  },
  inputError: { borderColor: '#EF4444' },
  error: { color: '#FF8A9C', fontSize: 13, marginTop: 10, textAlign: 'center', lineHeight: 18 },

  btn: { marginTop: 18, paddingVertical: 15, borderRadius: 14, backgroundColor: '#7C3AED', alignItems: 'center' },
  btnOff: { opacity: 0.4 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },

  wa: {
    alignItems: 'center', paddingVertical: 14, borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(37,211,102,0.45)', backgroundColor: 'rgba(37,211,102,0.08)',
  },
  waText: { color: '#25D366', fontSize: 14, fontWeight: '700' },
  waNum: { color: 'rgba(200,190,230,0.6)', fontSize: 12, marginTop: 2 },
});
