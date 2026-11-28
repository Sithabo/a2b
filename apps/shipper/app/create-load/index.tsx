import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Dimensions,
  ScrollView,
  Platform,
  BackHandler,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Anchor,
  ChevronRight,
  ShieldAlert,
} from "lucide-react-native";
import type { LocationData } from "@a2b/core";
import { useShipmentStore } from "@/store/useShipmentStore";
import { LocationSearchModal } from "@/components/LocationSearchModal";
import { MapPinPicker } from "@/components/MapPinPicker";
import { RouteMapPreview } from "@/components/RouteMapPreview";
import { LocationPicker } from "@/components/LocationPicker";
import {
  Button,
  ScreenHeader,
  Text,
  colors,
  elevation,
  layout,
  radius,
  spacing,
} from "@a2b/ui";

export default function RouteSelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const pickupLocation = useShipmentStore((state) => state.pickupLocation);
  const dropoffLocation = useShipmentStore((state) => state.dropoffLocation);
  const isImportFlow = useShipmentStore((state) => state.isImportFlow);
  const setPickupLocation = useShipmentStore((state) => state.setPickupLocation);
  const setDropoffLocation = useShipmentStore((state) => state.setDropoffLocation);
  const setCurrentStep = useShipmentStore((state) => state.setCurrentStep);
  const resetRouteState = useShipmentStore((state) => state.resetRouteState);

  const [activeModalType, setActiveModalType] = useState<"pickup" | "dropoff" | null>(null);
  const [picker, setPicker] = useState<{ type: "pickup" | "dropoff"; location: LocationData | null } | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const afterPickerDismiss = useRef<(() => void) | null>(null);
  const [searchDismissed, setSearchDismissed] = useState(true);
  const [showPortVerification, setShowPortVerification] = useState(false);

  // Sync wizard steps on load
  useEffect(() => {
    setCurrentStep(1);
  }, [setCurrentStep]);

  const openSearch = (type: "pickup" | "dropoff") => {
    setSearchDismissed(false);
    setActiveModalType(type);
  };

  const openMap = (location?: LocationData) => {
    if (!activeModalType) return;
    setPickerVisible(true);
    setPicker({
      type: activeModalType,
      location: location ?? (activeModalType === "pickup" ? pickupLocation : dropoffLocation),
    });
    setActiveModalType(null);
  };

  const finishPickerDismiss = () => {
    const action = afterPickerDismiss.current;
    afterPickerDismiss.current = null;
    action?.();
  };

  const dismissPicker = (action: () => void) => {
    afterPickerDismiss.current = action;
    setPickerVisible(false);
    if (Platform.OS !== "ios") finishPickerDismiss();
  };

  const handleConfirmLocation = (location: LocationData) => {
    if (picker?.type === "pickup") {
      setPickupLocation(location);
      if (location.isPort) setShowPortVerification(true);
    } else if (picker?.type === "dropoff") {
      setDropoffLocation(location);
    }
    setPicker(null);
  };

  const handleCancelAndBack = useCallback(() => {
    resetRouteState();
    router.back();
  }, [resetRouteState, router]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      handleCancelAndBack();
      return true;
    });
    return () => subscription.remove();
  }, [handleCancelAndBack]));

  const handleProceedToCargo = () => {
    setCurrentStep(2);
    router.push("/create-load/cargo-details");
  };

  const isFormComplete = pickupLocation !== null && dropoffLocation !== null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title="Post a Load"
        subtitle={isImportFlow ? "Step 1 of 5: Import route" : "Step 1 of 5: Route"}
        onBackPress={handleCancelAndBack}
        onCancelPress={handleCancelAndBack}
      />

      {/* Main Content Area */}
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="h1" tone="primary">Specify Route Details</Text>
        <Text variant="bodySm" tone="muted">
          Select your cargo source and final delivery point. Importing wharves trigger customs validations automatically.
        </Text>

        {pickupLocation && dropoffLocation && (
          <RouteMapPreview pickup={pickupLocation} dropoff={dropoffLocation} />
        )}

        {/* Locations Routing Component */}
        <LocationPicker
          style={styles.locationPickerContainer}
          startLocation={pickupLocation?.name || ""}
          endLocation={dropoffLocation?.name || ""}
          onPressStart={() => openSearch("pickup")}
          onPressEnd={() => openSearch("dropoff")}
          onSwap={() => {
            const temp = pickupLocation;
            setPickupLocation(dropoffLocation);
            setDropoffLocation(temp);
            if (dropoffLocation?.isPort) setShowPortVerification(true);
          }}
        />
      </ScrollView>

      {/* Sticky Bottom Actions */}
      <View style={[styles.footer, { paddingBottom: insets.bottom > 0 ? insets.bottom : spacing.lg }]}>
        <Button
          title="Next: Cargo details"
          onPress={handleProceedToCargo}
          disabled={!isFormComplete}
          icon={ChevronRight}
          iconPosition="right"
        />
      </View>

      {/* Full Screen Autocomplete Modals */}
      <LocationSearchModal
        isVisible={activeModalType !== null}
        onClose={() => setActiveModalType(null)}
        onSelectLocation={openMap}
        onChooseOnMap={() => openMap()}
        onDismiss={() => setSearchDismissed(true)}
        title={activeModalType === "pickup" ? "Select Start Location" : "Select Delivery Location"}
        placeholder={
          activeModalType === "pickup"
            ? "Search ports, terminals or addresses..."
            : "Search delivery addresses..."
        }
      />

      {picker && (Platform.OS !== "ios" || searchDismissed) && (
        <MapPinPicker
          isVisible={pickerVisible}
          onDismiss={finishPickerDismiss}
          type={picker.type}
          initialLocation={picker.location}
          onClose={() => dismissPicker(() => {
            const type = picker.type;
            setPicker(null);
            openSearch(type);
          })}
          onConfirm={(location) => dismissPicker(() => handleConfirmLocation(location))}
        />
      )}

      {/* Focused Interstitial Port Pickup Verification Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showPortVerification}
        onRequestClose={() => setShowPortVerification(false)}
      >
        <View style={styles.verificationOverlay}>
          <View style={styles.verificationBackdrop} />
          
          <View style={styles.verificationContainer}>
            <View style={styles.modalHeaderIconBg}>
              <Anchor size={30} color={colors.accent} />
            </View>
            
            <Text variant="h2" align="center">⚓ Port Pickup Verified</Text>
            
            <Text variant="bodySm" tone="secondary" align="center">
              This shipment originates from a customs-controlled zone. A2B will require valid clearing documentation (Form C21/Bill of Lading) on Step 2 to bypass port gates seamlessly.
            </Text>
            
            <View style={styles.warningBox}>
              <ShieldAlert size={18} color={colors.warning} />
              <Text variant="caption" color={colors.warning} style={styles.warningBoxText}>
                Failure to provide valid paperwork halts driver clearance at port checkpoints.
              </Text>
            </View>

            <Button
              title="Proceed to Cargo Details"
              onPress={() => {
                setShowPortVerification(false);
                // Prompt user to complete flow
              }}
              fullWidth
              style={styles.modalCTAButton}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: layout.gutter,
    gap: spacing.lg,
  },
  locationPickerContainer: {
    marginTop: spacing.xs,
  },
  footer: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  verificationOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  verificationBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  verificationContainer: {
    width: Dimensions.get("window").width * 0.88,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing["2xl"],
    alignItems: "center",
    gap: spacing.lg,
    ...elevation.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeaderIconBg: {
    width: 60,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: colors.accentMuted,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.warningMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: spacing.sm,
    width: "100%",
  },
  warningBoxText: {
    flex: 1,
  },
  modalCTAButton: {
    marginTop: spacing.sm,
  },
});
