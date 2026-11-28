import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MARKET_CODES, markets, type MarketCode } from '@a2b/core';
import { SegmentedControl, spacing, Text, TextField } from '@a2b/ui';

export interface PhoneFieldProps {
  market: MarketCode;
  onMarketChange: (market: MarketCode) => void;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  /**
   * A US tester's number instead of a Guyana / Uganda one: no country switch,
   * a +1 prefix. The API only lets listed tester numbers in.
   */
  usNumber?: boolean;
}

/** US numbers for testers; the market a tester's account uses comes from the API. */
export const US_PHONE = { callingCode: '+1', example: '405 555 0123' };

/** National number input with a Guyana / Uganda switch (A2B's only markets). */
export function PhoneField({ market, onMarketChange, value, onChangeText, error, usNumber }: PhoneFieldProps) {
  const phone = usNumber ? US_PHONE : markets[market].phone;
  return (
    <View style={styles.wrapper}>
      {!usNumber && (
        <SegmentedControl
          accessibilityLabel="Country"
          value={market}
          onChange={onMarketChange}
          options={MARKET_CODES.map((code) => ({ value: code, label: `${markets[code].flag} ${markets[code].name}` }))}
        />
      )}
      <TextField
        label={usNumber ? 'US mobile number' : 'Mobile number'}
        value={value}
        onChangeText={onChangeText}
        placeholder={phone.example}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        error={error}
        leading={
          // A number typed with its own country code (e.g. a +1 tester) needs no prefix
          value.trim().startsWith('+') ? undefined : (
            <Text variant="bodyStrong" tone="secondary">
              {phone.callingCode}
            </Text>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.lg },
});
