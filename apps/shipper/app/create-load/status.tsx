import React from "react";
import { View, ScrollView, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, CircleAlert } from "lucide-react-native";
import {
  Button,
  ScreenHeader,
  Text,
  colors,
  layout,
  radius,
  spacing,
} from "@a2b/ui";
import { formatMarketTime, formatMoney } from "@a2b/core";
import { FormSection } from "@/components/create-load/FormSection";
import { useMarket } from "@/store/useMarket";
import {
  parseLoadId,
  shipmentRoute,
  trackingLabel,
  useShipment,
} from "@/lib/loads";

export default function StatusScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const market = useMarket();
  const { state, trackingId } = useLocalSearchParams<{
    state: "confirmed" | "unconfirmed";
    trackingId?: string;
  }>();
  const loadId = parseLoadId(trackingId);
  const { data: shipment, isPending, isError } = useShipment(loadId);
  const isSuccess = state === "confirmed";
  const inReview = shipment?.status === "IN_REVIEW";
  const isPosted = shipment?.status === "OPEN";

  return (
    <View style={styles.container}>
      <ScreenHeader title="Post a Load" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero} accessibilityLiveRegion="polite">
          <View style={[styles.icon, !isSuccess && styles.failureIcon]}>
            {isSuccess ? (
              <Check size={40} color={colors.primary} />
            ) : (
              <CircleAlert size={40} color={colors.danger} />
            )}
          </View>
          <Text
            variant="h1"
            tone={isSuccess ? "primary" : "danger"}
            align="center"
          >
            {!isSuccess
              ? "Load not posted"
              : inReview
                ? "Submitted for review"
                : isPosted
                  ? "Load posted"
                  : "Load submitted"}
          </Text>
          <Text tone="secondary" align="center">
            {isSuccess
              ? inReview
                ? "We’re checking your customs documents. Your load goes live for drivers once they’re approved."
                : isPosted
                  ? `Drivers in ${market.name} can now see your load`
                  : "Check your load details below for the latest status."
              : "We couldn’t post your load. Please try again."}
          </Text>
        </View>
        {isSuccess && (
          <FormSection title="Load summary">
            {shipment ? (
              <>
                <View style={styles.detail}>
                  <Text variant="label" tone="muted">
                    Load reference
                  </Text>
                  <Text variant="bodyStrong">{trackingLabel(shipment)}</Text>
                </View>
                <View style={styles.detail}>
                  <Text variant="label" tone="muted">
                    Route
                  </Text>
                  <Text variant="bodyStrong">
                    {shipment.pickupSummary} → {shipment.dropoffSummary}
                  </Text>
                </View>
                <View style={styles.detail}>
                  <Text variant="label" tone="muted">
                    Pickup date
                  </Text>
                  <Text>
                    {shipment.readyAt
                      ? formatMarketTime(shipment.readyAt, market, "date")
                      : "Not specified"}
                  </Text>
                </View>
                <View style={styles.offer}>
                  <Text variant="label" tone="muted">
                    Your offer
                  </Text>
                  <Text variant="h2" tone="primary">
                    {formatMoney(shipment.offerPrice, market)}
                  </Text>
                </View>
              </>
            ) : (
              <Text tone="muted">
                {loadId && isPending && !isError
                  ? "Loading load details…"
                  : "Load details are unavailable. You can find your load on the home screen."}
              </Text>
            )}
          </FormSection>
        )}
      </ScrollView>
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        {isSuccess ? (
          <Button
            title="Track this load"
            disabled={!loadId}
            onPress={() => {
              if (shipment) router.replace(shipmentRoute(shipment));
              else if (loadId)
                router.replace({
                  pathname: "/pending-delivery",
                  params: { trackingId: String(loadId) },
                });
            }}
          />
        ) : (
          <Button title="Try again" onPress={() => router.back()} />
        )}
        <Button
          title="Back to home"
          variant="ghost"
          onPress={() => router.replace("/(tabs)")}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: layout.gutter, gap: spacing.xl },
  hero: { alignItems: "center", gap: spacing.lg, paddingVertical: spacing.xl },
  icon: {
    width: 80,
    height: 80,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  failureIcon: { backgroundColor: colors.dangerMuted },
  detail: { gap: spacing.xs },
  offer: {
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.lg,
  },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
