import React, { useState } from "react";
import { View, ScrollView, StyleSheet, RefreshControl, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Bell,
  Home,
  MapPin,
  Search,
  Calculator,
  ChevronRight,
  Package,
  Plus,
  User,
  AlertTriangle,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SentBackCard } from "@/components/SentBackCard";
import { TrackingCard } from "@/components/TrackingCard";
import { ShippingCard } from "@/components/ShippingCard";
import { ToolCard } from "@/components/ToolCard";
import { useUserProfile } from "@/store/useShipperProfile";
import { useShipmentStore } from "@/store/useShipmentStore";
import {
  Card,
  ChipGroup,
  EmptyState,
  Text,
  TextField,
  colors,
  layout,
  radius,
  spacing,
  tones,
} from "@a2b/ui";
import { cargoLabel, isActiveStatus, statusGroup } from "@a2b/core";
import { Avatar, QueryFallback } from "@a2b/features";
import { isSentBack, shipmentRoute, useMyShipments } from "@/lib/loads";

const STATUS_FILTERS = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "PENDING", label: "Pending" },
  { value: "COMPLETED", label: "Completed" },
] as const satisfies { value: string; label: string }[];

export default function HomeScreen() {
  const router = useRouter();
  const userProfile = useUserProfile();
  const draft = useShipmentStore((state) => state.draft);
  const shipmentsQuery = useMyShipments();
  const { refetch, isRefetching } = shipmentsQuery;
  const shipments = shipmentsQuery.data ?? [];
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | "ACTIVE" | "PENDING" | "COMPLETED">("ALL");
  const insets = useSafeAreaInsets();
  const greetingName = (userProfile?.name || userProfile?.company)?.trim().split(/\s+/)[0];

  const filteredShipments = shipments.filter((s) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query || (
      String(s.id).includes(query) ||
      s.reference.toLowerCase().includes(query) ||
      s.pickupSummary.toLowerCase().includes(query) ||
      s.dropoffSummary.toLowerCase().includes(query) ||
      cargoLabel(s.cargoType).toLowerCase().includes(query)
    );

    const group = statusGroup(s.status);
    const matchesStatus =
      selectedStatus === "ALL" ||
      (selectedStatus === "ACTIVE" && group === "active") ||
      (selectedStatus === "PENDING" && group === "pending") ||
      (selectedStatus === "COMPLETED" && group === "done");

    return matchesSearch && matchesStatus;
  });

  const activeShipments = filteredShipments.filter(
    (s) => isActiveStatus(s.status)
  );
  
  const recentShipments = filteredShipments.filter(
    (s) => statusGroup(s.status) !== "draft"
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.onPrimary} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.primary, colors.background]}
          locations={[0, 0.85]}
          style={[styles.gradientHeader, { paddingTop: insets.top }]}
        >
          {/* Header Integrated into Body */}
          <View style={styles.headerContainer}>
            <View style={styles.headerTextContainer}>
              <Text variant="h1" tone="inverse" numberOfLines={1}>
                {greetingName ? `Hey, ${greetingName}` : "Welcome back"}
              </Text>
              <View style={styles.locationContainer}>
                <MapPin color={colors.onPrimaryMuted} size={14} />
                <Text variant="bodySm" color={colors.onPrimaryMuted}>
                  {userProfile?.region || "Select Region"}
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Account"
              onPress={() => router.push("/(tabs)/account")}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <View style={styles.avatarContainer}>
                {userProfile?.avatarPath ? (
                  <Avatar path={userProfile.avatarPath} name={userProfile.name} size={44} />
                ) : (
                  <User color={colors.onPrimary} size={22} />
                )}
              </View>
            </Pressable>
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <TextField
              leading={<Search color={colors.textPlaceholder} size={20} />}
              placeholder="Search Shipping"
              accessibilityLabel="Search shipments"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Status Pills */}
          {(shipmentsQuery.data?.length ?? 0) > 0 && (
            <View style={styles.pillsContainer}>
              <ChipGroup
                scroll
                options={[...STATUS_FILTERS]}
                value={selectedStatus}
                onChange={setSelectedStatus}
              />
            </View>
          )}

          {/* Top Content inside gradient */}
          <View style={styles.topContent}>
            {shipments.filter(isSentBack).map((load) => (
              <SentBackCard key={load.id} load={load} onPress={() => router.push(shipmentRoute(load))} />
            ))}
            {/* Active Alert Card if draft exists */}
            {draft?.savedAt && (
              <Card
                padding="lg"
                onPress={() => router.push("/create-load/document-vault")}
                accessibilityLabel="Unfinished import shipment. Complete document vault uploads"
                style={styles.alertCard}
              >
                <View style={styles.alertCardHeader}>
                  <AlertTriangle color={colors.accent} size={20} />
                  <Text variant="bodyStrong" color={colors.warning} style={styles.flexShrink}>
                    Unfinished import shipment
                  </Text>
                </View>
                <Text variant="caption" color={tones.warning.fg}>
                  Your route information from {draft.pickup?.name ?? "your pickup point"} is saved. Tap here to complete your document uploads and release this load.
                </Text>
                <View style={styles.alertCardFooter}>
                  <Text variant="label" color={colors.warning}>Complete Document Vault Uploads</Text>
                  <ChevronRight color={colors.accent} size={16} />
                </View>
              </Card>
            )}

            {/* Current Tracking Cards */}
            {activeShipments.map((s) => (
              <TrackingCard
                key={s.id}
                shipment={s}
                onPress={() => router.push(shipmentRoute(s))}
              />
            ))}

            {/* Action Tools Grid */}
            <View style={styles.toolsGrid}>
              <ToolCard
                title={"Calculate\nShipping Cost"}
                icon={Calculator}
                onPress={() => router.push("/calculator")}
              />
            </View>
          </View>
        </LinearGradient>

        {/* Bottom Content on pure white page background */}
        <View style={styles.bottomContent}>
          {/* Recent Shipping Section */}
          {recentShipments.length > 0 && (
            <View style={styles.recentSection}>
              <Text variant="h2">Recent Shipping</Text>

              {recentShipments.map((s) => (
                <ShippingCard
                  key={s.id}
                  shipment={s}
                  imageSource={require("@/assets/images/cargo_box.png")}
                  onPress={() => router.push(shipmentRoute(s))}
                />
              ))}
            </View>
          )}

          {/* Loading, or couldn't load (rather than "no shipments") */}
          {!shipmentsQuery.data && (
            <QueryFallback
              error={shipmentsQuery.error}
              onRetry={() => refetch()}
              errorMessage="We couldn't load your shipments."
            />
          )}

          {/* Empty State: first-time user vs filtered search */}
          {shipmentsQuery.data && filteredShipments.length === 0 && (
            <Card padding="none">
              {shipmentsQuery.data.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="Post your first load"
                  message="Tap the + button in the bottom bar to create an order, enter your pickup and drop-off details, and match with a verified driver."
                  action={
                    <View style={styles.tabPreviewWrapper} accessible={false}>
                      <View style={styles.tabPreviewBar}>
                        <View style={styles.tabPreviewActive}>
                          <Home size={15} color={colors.onPrimary} strokeWidth={2.2} />
                        </View>
                        <View style={styles.tabPreviewPlusHighlight}>
                          <Plus size={16} color={colors.text} strokeWidth={2.5} />
                        </View>
                        <View style={styles.tabPreviewInactive}>
                          <Bell size={15} color={colors.text} strokeWidth={2} />
                        </View>
                        <View style={styles.tabPreviewInactive}>
                          <User size={15} color={colors.text} strokeWidth={2} />
                        </View>
                      </View>
                    </View>
                  }
                />
              ) : (
                <EmptyState
                  icon={Package}
                  title="No Shipments Found"
                  message={
                    searchQuery.trim()
                      ? `We couldn't find any shipments matching "${searchQuery}"`
                      : "No shipments match this filter yet."
                  }
                />
              )}
            </Card>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientHeader: {
    width: "100%",
  },
  topContent: {
    paddingHorizontal: layout.gutter,
    gap: spacing.xl,
    paddingBottom: spacing["2xl"],
  },
  bottomContent: {
    paddingHorizontal: layout.gutter,
    gap: spacing.xl,
    paddingTop: spacing.md,
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: layout.gutter,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  headerTextContainer: {
    flex: 1,
    paddingRight: spacing.md,
    gap: spacing.xxs,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.onPrimary,
    backgroundColor: colors.onPrimaryWash,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.xxs,
  },
  pressed: {
    opacity: 0.85,
  },
  searchContainer: {
    marginHorizontal: layout.gutter,
    marginBottom: spacing["2xl"],
  },
  pillsContainer: {
    paddingHorizontal: layout.gutter,
    marginBottom: spacing.xl,
  },
  toolsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.lg,
  },
  recentSection: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
  },
  alertCard: {
    backgroundColor: colors.warningMuted,
    borderColor: colors.accent,
    gap: spacing.sm,
  },
  alertCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  tabPreviewWrapper: {
    alignItems: "center",
    marginTop: spacing.xs,
  },
  tabPreviewBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  tabPreviewActive: {
    width: 36,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  tabPreviewPlusHighlight: {
    width: 36,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  tabPreviewInactive: {
    width: 36,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  flexShrink: {
    flexShrink: 1,
  },
  alertCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: tones.warning.bg,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
  },
});
