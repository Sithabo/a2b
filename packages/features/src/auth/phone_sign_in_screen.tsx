import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { LucideIcon } from 'lucide-react-native';
import { parsePhone, markets, type MarketCode } from '@a2b/core';
import { apiErrorMessage } from '@a2b/api-client';
import { Badge, Button, colors, layout, radius, spacing, Text } from '@a2b/ui';
import { useAppSession } from '../session/session_context.tsx';
import { PhoneField, US_PHONE } from './phone_field.tsx';

/**
 * Beta builds show a "Testing from the US?" link so testers on the API's
 * OTP_TESTER_PHONES list can sign in with a +1 number. Off unless the build sets it.
 */
const US_TESTER_SIGNIN = process.env.EXPO_PUBLIC_US_TESTER_SIGNIN === '1';

export interface PhoneSignInScreenProps {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  subtitle: string;
  /**
   * Called with the E.164 number once a code has been sent. Development API builds
   * also return the code itself (`devCode`) so it can be shown on the verify screen.
   */
  onCodeSent: (phone: string, devCode?: string) => void;
  footer?: React.ReactNode;
}

export function PhoneSignInScreen({ icon: Icon, eyebrow, title, subtitle, onCodeSent, footer }: PhoneSignInScreenProps) {
  const { api } = useAppSession();
  const [market, setMarket] = useState<MarketCode>('UG');
  const [number, setNumber] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [usNumber, setUsNumber] = useState(false);

  const handleSend = async () => {
    // "+1 405…" parses as written; anything else is read as a number in the chosen
    // country, or as a US number in tester mode
    const typed = number.trim();
    const input = usNumber && !typed.startsWith('+') ? `${US_PHONE.callingCode}${typed}` : typed;
    const phone = parsePhone(input, markets[market]);
    if (!phone) {
      setError(
        usNumber
          ? 'Enter a valid US mobile number'
          : typed.startsWith('+')
            ? 'Enter a valid mobile number including the country code'
            : `Enter a valid ${markets[market].name} mobile number`
      );
      return;
    }
    setError('');
    setIsSending(true);
    try {
      const { data } = await api.auth.requestOtp({ body: { phone } });
      onCodeSent(data.phone, 'devCode' in data ? (data.devCode as string) : undefined);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.iconTile}>
              <Icon color={colors.onPrimary} size={32} />
            </View>
            <Badge label={eyebrow} tone="warning" style={{ alignSelf: 'center' }} />
            <Text variant="h1" tone="primary" align="center">
              {title}
            </Text>
            <Text tone="secondary" align="center">
              {subtitle}
            </Text>
          </View>

          <PhoneField
            market={market}
            onMarketChange={(m) => {
              setMarket(m);
              setError('');
            }}
            value={number}
            onChangeText={(v) => {
              setNumber(v);
              setError('');
            }}
            error={error}
            usNumber={usNumber}
          />
          {US_TESTER_SIGNIN && (
            <Pressable
              accessibilityRole="link"
              onPress={() => {
                setUsNumber((on) => !on);
                setNumber('');
                setError('');
              }}
              hitSlop={spacing.sm}
              style={styles.testerLink}
            >
              <Text variant="bodySm" tone="secondary" style={styles.underline}>
                {usNumber ? 'Use a Guyana or Uganda number instead' : 'Testing from the US? Use a US number'}
              </Text>
            </Pressable>
          )}

          <Button title="Send verification code" onPress={handleSend} loading={isSending} disabled={!number.trim()} />
          {footer}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: layout.gutter, gap: spacing['2xl'], flexGrow: 1, justifyContent: 'center' },
  hero: { alignItems: 'center', gap: spacing.md },
  testerLink: { alignSelf: 'center', marginTop: -spacing.md },
  underline: { textDecorationLine: 'underline' },
  iconTile: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
