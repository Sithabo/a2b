import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, TriangleAlert, Upload } from "lucide-react-native";
import { Badge, Text, colors, layout, radius, spacing } from "@a2b/ui";
import type { DocumentRequirement } from "@a2b/core";
import type { DraftDocument } from "@/store/useShipmentStore";

export type LoadDocumentRequirement = Pick<
  DocumentRequirement,
  "id" | "label" | "issuer" | "acceptedForms"
>;

export function DocumentRow({
  document,
  file,
  onServer,
  onPress,
}: {
  document: LoadDocumentRequirement;
  file?: DraftDocument | null;
  onServer: boolean;
  onPress: () => void;
}) {
  const uploaded = !!file || onServer;
  const serverOnly = onServer && !file;
  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${document.label}, ${uploaded ? "uploaded" : "missing"}${serverOnly ? "" : file ? ", document actions" : ", add document"}`}
        accessibilityState={{ disabled: serverOnly }}
        disabled={serverOnly}
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.details}>
          <Text variant="bodyStrong">{document.label}</Text>
          <Text variant="caption" tone="muted">
            Issued by {document.issuer}
          </Text>
          {document.acceptedForms && (
            <Text variant="caption" tone="muted">
              {document.acceptedForms.join(" or ")}
            </Text>
          )}
          <Badge
            label={uploaded ? "Uploaded" : "Missing"}
            tone={uploaded ? "success" : "neutral"}
          />
          {file ? (
            <Text variant="caption" tone="secondary">
              {file.name}
              {file.size ? ` (${file.size})` : ""}
            </Text>
          ) : (
            <Text variant="caption" tone="secondary">
              {serverOnly ? "Already uploaded to A2B" : "Tap to add a document"}
            </Text>
          )}
        </View>
        {!serverOnly &&
          (file ? (
            <ChevronRight size={20} color={colors.primary} />
          ) : (
            <Upload size={20} color={colors.primary} />
          ))}
      </Pressable>
      {document.id === "go_invest_concession" && (
        <View style={styles.warning}>
          <TriangleAlert size={20} color={colors.warning} />
          <Text variant="caption" color={colors.warning} style={styles.details}>
            Warning: Upload the concession approval requested for this cargo.
            Eligibility is determined by the relevant customs authority.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    minHeight: layout.touchMin,
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  details: { flex: 1, gap: spacing.sm },
  pressed: { opacity: 0.85 },
  warning: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.warningMuted,
    borderRadius: radius.md,
  },
});
