import React from "react";
import { StyleSheet, View } from "react-native";
import { Circle, MapPin } from "lucide-react-native";
import type { LocationData } from "@a2b/core";
import { Card, Text, colors, spacing } from "@a2b/ui";

export interface RouteMapPreviewProps {
  pickup: LocationData;
  dropoff: LocationData;
}

export function RouteMapPreviewFallback({ pickup, dropoff }: RouteMapPreviewProps) {
  return (
    <Card variant="muted" style={styles.card}>
      <Text variant="label" tone="primary">YOUR ROUTE</Text>
      <View style={styles.row}>
        <Circle size={20} color={colors.primary} />
        <View style={styles.address}>
          <Text variant="bodyStrong">{pickup.name}</Text>
          <Text variant="caption" tone="muted">{pickup.address ?? "Pickup"}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <MapPin size={20} color={colors.accent} />
        <View style={styles.address}>
          <Text variant="bodyStrong">{dropoff.name}</Text>
          <Text variant="caption" tone="muted">{dropoff.address ?? "Drop-off"}</Text>
        </View>
      </View>
      <Text variant="caption" tone="muted">Straight-line route between your two points.</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 200, justifyContent: "center", gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  address: { flex: 1, gap: spacing.xxs },
});
