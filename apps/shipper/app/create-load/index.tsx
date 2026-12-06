import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  StyleSheet,
  Modal,
  ScrollView,
  Platform,
  BackHandler,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Anchor, ChevronRight } from "lucide-react-native";
import type { LocationData } from "@a2b/core";
import { useMarket } from "@/store/useMarket";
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
  const market = useMarket();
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
  const [showCustomsPrompt, setShowCustomsPrompt] = useState(false);

  const changePickupAfterDismiss = useRef(false);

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
      if (location.isPort) setShowCustomsPrompt(true);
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
            if (dropoffLocation?.isPort) setShowCustomsPrompt(true);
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

      {/* Customs requirements for the selected market */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showCustomsPrompt}
        onRequestClose={() => setShowCustomsPrompt(false)}
        onDismiss={() => {
          if (changePickupAfterDismiss.current) {
            changePickupAfterDismiss.current = false;
            openSearch("pickup");
          }
        }}
      >
        <View style={[styles.customsOverlay, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.customsBackdrop} />
          
          <ScrollView style={styles.customsContainer} contentContainerStyle={styles.modalContent} accessibilityViewIsModal>
            <View style={styles.modalHeaderIconBg}>
              <Anchor size={30} color={colors.accent} />
            </View>
            
            <Text variant="h2" align="center">Pickup is in a customs zone</Text>
            <Text variant="bodySm" tone="secondary" align="center">
              This is an import load. You’ll upload customs documents in step 5 before posting.
            </Text>
            <View style={styles.documentList}>
              <Text variant="bodyStrong">Required in {market.name}</Text>
              <Text variant="caption" tone="muted">Customs authority: {market.customsAuthority}</Text>
              {market.documents.filter((doc) => doc.rule.kind === "always").map((doc) => (
                <Text key={doc.id} variant="bodySm">{doc.label}</Text>
              ))}
              <Text variant="caption" tone="muted">Additional documents may be required for your cargo.</Text>
            </View>
            <Button title="Continue" onPress={() => setShowCustomsPrompt(false)} fullWidth />
            <Button
              title="Change pickup"
              variant="ghost"
              fullWidth
              onPress={() => {
                setShowCustomsPrompt(false);
                if (Platform.OS === "ios") changePickupAfterDismiss.current = true;
                else openSearch("pickup");
              }}
            />
          </ScrollView>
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
  customsOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  customsBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  customsContainer: {
    width: "88%",
    flexGrow: 0,
    maxHeight: "100%",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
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
  modalContent: {
    padding: spacing["2xl"],
    alignItems: "center",
    gap: spacing.lg,
  },
  documentList: { width: "100%", gap: spacing.sm },
});
