import React from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Text, spacing } from "@a2b/ui";
import {
  cargoLabel,
  formatMarketTime,
  formatMoney,
  type Market,
} from "@a2b/core";
import type { NewLoadInput } from "@/lib/loads";
import { pickupWindows, type PickupWindow } from "@/lib/create-load";
import { FormSection } from "./FormSection";

export function ReviewSummary({
  input,
  market,
  pickupWindow,
  isPosting,
  onPost,
  onEdit,
}: {
  input: NewLoadInput;
  market: Market;
  pickupWindow: PickupWindow | null;
  isPosting: boolean;
  onPost: () => void;
  onEdit: () => void;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const cargo = input.cargo;
  const dimensions = cargo.dimensions;
  const dateTime = (date?: string) =>
    `${formatMarketTime(date, market, "date")} at ${formatMarketTime(date, market, "time")}`;
  return (
    <View
      style={[
        styles.content,
        { maxHeight: height * 0.65, paddingBottom: insets.bottom },
      ]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <FormSection title="Route">
          <Text variant="label">Pickup</Text>
          <Text>{input.pickup?.name}</Text>
          <Text variant="label">Deliver to</Text>
          <Text>{input.dropoff?.name}</Text>
        </FormSection>
        <FormSection title={cargoLabel(cargo.type)}>
          <Text>
            {cargo.weightKg?.toLocaleString(market.currency.locale)} kg total
          </Text>
          {dimensions && dimensions.lengthMeters > 0 && (
            <Text>Length: {dimensions.lengthMeters} m</Text>
          )}
          {dimensions && dimensions.widthMeters > 0 && (
            <Text>Width: {dimensions.widthMeters} m</Text>
          )}
          {dimensions && dimensions.heightMeters > 0 && (
            <Text>Height: {dimensions.heightMeters} m</Text>
          )}
          {!!cargo.volumeCubicMeters && (
            <Text>Volume: {cargo.volumeCubicMeters} m³</Text>
          )}
          {cargo.chemicalContainer && (
            <Text>
              Containment: {cargo.chemicalContainer.replaceAll("_", " ")}
            </Text>
          )}
          {cargo.storageEnvironment && (
            <Text>Storage: {cargo.storageEnvironment.toLowerCase()}</Text>
          )}
          {cargo.requiresFlatbedLowboy && (
            <Text>Flatbed / lowboy required</Text>
          )}
          {cargo.requiresHydraulicTipper && (
            <Text>Hydraulic tipper required</Text>
          )}
        </FormSection>
        <FormSection title="Schedule">
          <Text>
            Pickup: {formatMarketTime(input.readyAt, market, "date")}
            {pickupWindow ? `, ${pickupWindows[pickupWindow]}` : ""}
          </Text>
          <Text>Deliver by: {dateTime(input.deadlineAt)}</Text>
          <Text variant="caption" tone="muted">
            {market.timezone.label}
          </Text>
        </FormSection>
        <FormSection title="Your offer">
          <Text variant="h2">{formatMoney(input.offerPrice, market)}</Text>
        </FormSection>
      </ScrollView>
      <Button
        title="Post load"
        onPress={onPost}
        loading={isPosting}
        disabled={isPosting}
      />
      <Button
        title="Back to price"
        variant="ghost"
        onPress={onEdit}
        disabled={isPosting}
      />
    </View>
  );
}
const styles = StyleSheet.create({ content: { gap: spacing.lg } });
