import React from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Text, spacing } from "@a2b/ui";
import type { DraftDocument } from "@/store/useShipmentStore";

export function DocumentPreview({
  file,
  label,
}: {
  file?: DraftDocument | null;
  label: string;
}) {
  return (
    <View style={styles.content}>
      {file?.uri ? (
        <Image
          source={{ uri: file.uri }}
          accessibilityLabel={`${label} preview`}
          accessible
          style={styles.image}
          contentFit="contain"
        />
      ) : (
        <Text tone="secondary">No image available</Text>
      )}
      {file && (
        <Text variant="caption" tone="muted">
          {file.name}
          {file.size ? ` (${file.size})` : ""}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  content: { flex: 1, gap: spacing.md, padding: spacing.lg },
  image: { flex: 1, width: "100%" },
});
