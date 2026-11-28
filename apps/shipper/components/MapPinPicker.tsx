import React, { useEffect, useRef, useState } from "react";
import { Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import MapView, { PROVIDER_GOOGLE, type Region } from "react-native-maps";
import * as Location from "expo-location";
import { ArrowLeft, LocateFixed, MapPin } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiErrorMessage } from "@a2b/api-client";
import type { LocationData } from "@a2b/core";
import { notify } from "@a2b/features";
import { Button, IconButton, colors, layout, spacing } from "@a2b/ui";
import { placeAtPoint } from "@/lib/places";
import { useMarket } from "@/store/useMarket";
import { nativeMapsAvailable } from "@/lib/maps";
import { MapPickerCard, type MapPinPickerProps } from "./MapPickerCard";
import { MapPinPickerFallback } from "./MapPinPickerFallback";

/** Full-screen map with a fixed centre pin; without a maps key, the search-only fallback. */
export function MapPinPicker(props: MapPinPickerProps) {
  return nativeMapsAvailable ? <NativeMapPinPicker {...props} /> : <MapPinPickerFallback {...props} />;
}

function NativeMapPinPicker({ isVisible, onDismiss, type, initialLocation, onClose, onConfirm }: MapPinPickerProps) {
  const insets = useSafeAreaInsets();
  const market = useMarket();
  const map = useRef<MapView>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revision = useRef(0);
  const mounted = useRef(true);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialRegion] = useState<Region>(() => {
    if (initialLocation) return { ...initialLocation, latitudeDelta: 0.008, longitudeDelta: 0.008 };
    const latitudes = market.places.map((place) => place.latitude);
    const longitudes = market.places.map((place) => place.longitude);
    const south = Math.min(...latitudes);
    const north = Math.max(...latitudes);
    const west = Math.min(...longitudes);
    const east = Math.max(...longitudes);
    return {
      latitude: (south + north) / 2,
      longitude: (west + east) / 2,
      latitudeDelta: Math.max((north - south) * 1.4, 0.02),
      longitudeDelta: Math.max((east - west) * 1.4, 0.02),
    };
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      revision.current += 1;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const invalidate = () => {
    revision.current += 1;
    if (timer.current) clearTimeout(timer.current);
    setLoading(true);
    setLocation(null);
    setError(null);
  };

  const resolve = (region: Region) => {
    invalidate();
    const request = revision.current;
    timer.current = setTimeout(async () => {
      try {
        const result = await placeAtPoint(region.latitude, region.longitude);
        if (mounted.current && revision.current === request) setLocation(result);
      } catch (err) {
        if (mounted.current && revision.current === request) setError(apiErrorMessage(err));
      } finally {
        if (mounted.current && revision.current === request) setLoading(false);
      }
    }, 400);
  };

  const useCurrentLocation = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!mounted.current) return;
      if (permission.status !== "granted") {
        notify("Location access is off", "You can still move the map to choose your point. Enable location access in Settings to use your current location.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      if (!mounted.current) return;
      invalidate();
      map.current?.animateToRegion({ ...position.coords, latitudeDelta: 0.008, longitudeDelta: 0.008 });
    } catch {
      if (mounted.current) notify("Couldn't find your location", "Please try again or move the map to your pickup or delivery point.");
    } finally {
      if (mounted.current) setLocating(false);
    }
  };

  return (
    <Modal visible={isVisible} onDismiss={onDismiss} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.mapArea}>
          <MapView
            ref={map}
            style={StyleSheet.absoluteFill}
            provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
            initialRegion={initialRegion}
            onMapReady={() => resolve(initialRegion)}
            // Only a drag invalidates the address: the map's own camera moves on open
            // fire onRegionChange without a matching onRegionChangeComplete on Android
            onRegionChange={(_, details) => {
              if (details?.isGesture) invalidate();
            }}
            onRegionChangeComplete={resolve}
            rotateEnabled={false}
            pitchEnabled={false}
            accessibilityLabel="Move the map to choose the exact location"
          />
          <View pointerEvents="none" style={styles.pin}>
            <MapPin size={44} color={colors.primary} fill={colors.surface} />
          </View>
          <View style={[styles.close, { top: insets.top + spacing.sm }]}>
            <IconButton icon={ArrowLeft} size={layout.touchMin} accessibilityLabel="Close map picker" onPress={onClose} />
          </View>
          <Button
            title="Use my current location"
            variant="secondary"
            icon={LocateFixed}
            loading={locating}
            onPress={useCurrentLocation}
            style={[styles.locate, { top: insets.top + layout.touchMin + spacing.lg }]}
          />
        </View>
        <ScrollView
          style={styles.card}
          contentContainerStyle={[styles.cardContent, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}
        >
          <MapPickerCard type={type} location={location} loading={loading || locating} error={error} onConfirm={onConfirm} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  mapArea: { ...StyleSheet.absoluteFillObject },
  pin: { position: "absolute", top: "50%", left: "50%", marginLeft: -22, marginTop: -44 },
  close: { position: "absolute", left: layout.gutter },
  locate: { position: "absolute", alignSelf: "center", backgroundColor: colors.surface },
  card: { position: "absolute", bottom: 0, left: 0, right: 0, maxHeight: "45%" },
  cardContent: { padding: spacing.md },
});
