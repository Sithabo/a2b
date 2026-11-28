import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import type { LocationData } from "@a2b/core";
import { Badge, Button, Card, Text, colors, spacing } from "@a2b/ui";

export interface MapPinPickerProps {
  isVisible: boolean;
  onDismiss: () => void;
  type: "pickup" | "dropoff";
  initialLocation: LocationData | null;
  onClose: () => void;
  onConfirm: (location: LocationData) => void;
}

interface MapPickerCardProps {
  type: MapPinPickerProps["type"];
  location: LocationData | null;
  loading?: boolean;
  error?: string | null;
  hint?: string;
  onConfirm: (location: LocationData) => void;
}

export function MapPickerCard({ type, location, loading, error, hint, onConfirm }: MapPickerCardProps) {
  const point = type === "pickup" ? "pickup" : "drop-off";
  return (
    <Card style={styles.card}>
      <Text variant="h3">{`Set ${point} point`}</Text>
      <Text variant="bodySm" tone="muted">
        {hint ?? "Move the map to put the pin on the exact gate or loading bay."}
      </Text>
      <View style={styles.address} accessibilityLiveRegion="polite">
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text variant="bodySm" tone="muted">Finding this address…</Text>
          </View>
        ) : error ? (
          <Text variant="bodySm" color={colors.danger}>{error}</Text>
        ) : location ? (
          <>
            <Text variant="bodyStrong">{location.name}</Text>
            <Text variant="bodySm" tone="secondary">{location.address ?? location.name}</Text>
            {location.isPort && <Badge label="Customs zone" tone="brand" />}
          </>
        ) : (
          <Text variant="bodySm" tone="muted">Search for a location to continue.</Text>
        )}
      </View>
      <Button
        title={`Confirm ${point}`}
        disabled={!location || loading || !!error}
        onPress={() => { if (location && !loading && !error) onConfirm(location); }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  address: { gap: spacing.xs, paddingVertical: spacing.sm },
  loading: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
