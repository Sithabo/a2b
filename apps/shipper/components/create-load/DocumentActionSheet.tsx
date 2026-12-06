import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { Button, IconButton, Text, colors, radius, spacing } from "@a2b/ui";
import type { DraftDocument } from "@/store/useShipmentStore";
import { DocumentPreview } from "./DocumentPreview";

export function DocumentActionSheet({
  visible,
  preview,
  label,
  file,
  onClose,
  onDismiss,
  onView,
  onReplace,
  onRemove,
}: {
  visible: boolean;
  preview: boolean;
  label: string;
  file?: DraftDocument | null;
  onClose: () => void;
  onDismiss: () => void;
  onView: () => void;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      <View style={[styles.overlay, { paddingTop: insets.top + spacing.lg }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close document actions"
          style={styles.backdrop}
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            preview && styles.preview,
            { paddingBottom: Math.max(insets.bottom, spacing.lg) },
          ]}
        >
          <View style={styles.header}>
            <Text variant="h3" style={styles.title}>
              {label}
            </Text>
            <IconButton
              icon={X}
              variant="plain"
              accessibilityLabel="Close document actions"
              onPress={onClose}
            />
          </View>
          {preview && <DocumentPreview file={file} label={label} />}
          <ScrollView
            style={styles.actionsScroll}
            contentContainerStyle={styles.actions}
          >
            {!preview && (
              <Button title="View" variant="secondary" onPress={onView} />
            )}
            <Button title="Replace" variant="secondary" onPress={onReplace} />
            <Button title="Remove" variant="danger" onPress={onRemove} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  sheet: {
    maxHeight: "100%",
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  preview: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { flex: 1 },
  actionsScroll: { flexGrow: 0 },
  actions: { gap: spacing.md },
});
