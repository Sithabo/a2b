import React from "react";
import { Modal, ScrollView, StyleSheet, View } from "react-native";
import { ArrowLeft, MapPin } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton, Text, colors, layout, spacing } from "@a2b/ui";
import { MapPickerCard, type MapPinPickerProps } from "./MapPickerCard";

export function MapPinPickerFallback({ isVisible, onDismiss, type, initialLocation, onClose, onConfirm }: MapPinPickerProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={isVisible} onDismiss={onDismiss} animationType="slide" onRequestClose={onClose}>
      <ScrollView contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg }]}>
        <IconButton icon={ArrowLeft} size={layout.touchMin} accessibilityLabel="Back to location search" onPress={onClose} />
        <View style={styles.intro}>
          <MapPin size={48} color={colors.primary} />
          <Text variant="h2">{type === "pickup" ? "Confirm your pickup" : "Confirm your drop-off"}</Text>
          <Text variant="body" tone="muted" align="center">Check this is the right place before you continue.</Text>
        </View>
        <MapPickerCard
          type={type}
          location={initialLocation}
          hint="Confirm the address below, or go back to search for another place."
          onConfirm={onConfirm}
        />
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: layout.gutter, backgroundColor: colors.background, gap: spacing.lg },
  intro: { flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.lg, paddingVertical: spacing.xl },
});
