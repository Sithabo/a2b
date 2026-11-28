import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import { Button, ChipGroup, Text, TextField, spacing } from "@a2b/ui";
import {
  cargoSurcharges,
  distanceKm,
  estimateTrip,
  formatMoney,
  vehicleClasses,
  type CargoDetails,
  type LocationData,
  type Market,
  type VehicleClass,
} from "@a2b/core";
import { FormSection } from "./FormSection";

export function OfferSection({
  value,
  onChange,
  cargo,
  pickup,
  dropoff,
  market,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  cargo: CargoDetails;
  pickup: LocationData | null;
  dropoff: LocationData | null;
  market: Market;
  error?: string;
}) {
  const [vehicle, setVehicle] = useState<VehicleClass>("CANTER");
  const distance = pickup && dropoff ? distanceKm(pickup, dropoff) : null;
  const surcharges = cargoSurcharges(cargo, market);
  const base =
    distance !== null
      ? estimateTrip(
          {
            distanceKm: distance,
            weightTons: (cargo.weightKg ?? 0) / 1000,
            vehicleClass: vehicle,
            urgencyPercent: 0,
          },
          market,
        ).total
      : null;
  const suggestion =
    base === null
      ? null
      : Math.round(
          base + surcharges.reduce((sum, item) => sum + item.amount, 0),
        );
  return (
    <View style={styles.content}>
      <FormSection title="Your offer">
        <TextField
          label={`Offer (${market.currency.code})`}
          accessibilityLabel={`Offer in ${market.currency.code}`}
          keyboardType="number-pad"
          value={value}
          onChangeText={onChange}
          error={error}
          hint="Enter a whole amount in your market currency."
        />
        <Text variant="bodySm" tone="muted">
          Carriers will see this amount when your load is posted.
        </Text>
      </FormSection>
      {suggestion !== null && (
        <FormSection title="Estimate for this route">
          <Text variant="bodySm" tone="secondary">
            {distance?.toLocaleString(market.currency.locale, {
              maximumFractionDigits: 1,
            })}{" "}
            km straight-line distance. Road distance and the final agreed price
            may differ.
          </Text>
          <Text variant="label">Vehicle used for estimate</Text>
          <ChipGroup
            options={(Object.keys(vehicleClasses) as VehicleClass[]).map(
              (value) => ({ value, label: vehicleClasses[value].label }),
            )}
            value={vehicle}
            onChange={setVehicle}
          />
          <Text variant="caption" tone="muted">
            For estimating only; no vehicle is reserved. No urgency premium is
            included.
          </Text>
          <Text variant="bodySm">
            Trip estimate: {formatMoney(base, market)}
          </Text>
          {surcharges.map((item) => (
            <Text key={item.id} variant="bodySm">
              {item.label}: {formatMoney(item.amount, market)}
            </Text>
          ))}
          <Text variant="h2">{formatMoney(suggestion, market)}</Text>
          <Button
            title="Use this estimate"
            variant="secondary"
            onPress={() => onChange(String(suggestion))}
          />
        </FormSection>
      )}
    </View>
  );
}
const styles = StyleSheet.create({ content: { gap: spacing.lg } });
