import React from "react";
import { StyleSheet } from "react-native";
import { Badge, Card, Text, spacing } from "@a2b/ui";
import { trackingLabel, type Load } from "@/lib/loads";

export function SentBackCard({
  load,
  onPress,
}: {
  load: Load;
  onPress: () => void;
}) {
  const count = load.customsReview?.rejected ?? 0;
  return (
    <Card
      onPress={onPress}
      style={styles.card}
      accessibilityLabel={`${trackingLabel(load)}. ${count} customs documents need replacing. Fix documents`}
    >
      <Badge label="Documents need attention" tone="danger" />
      <Text variant="h3">{trackingLabel(load)}</Text>
      <Text>
        {load.pickupSummary} → {load.dropoffSummary}
      </Text>
      <Text tone="secondary">
        A2B couldn’t accept some customs documents. {count}{" "}
        {count === 1 ? "document needs" : "documents need"} replacing.
      </Text>
      <Text variant="bodyStrong" tone="primary">
        Fix documents
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.sm } });
