import React, { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { Text, colors, radius, spacing } from "@a2b/ui";
import { nativeMapsAvailable } from "@/lib/maps";
import { RouteMapPreviewFallback, type RouteMapPreviewProps } from "./RouteMapPreviewFallback";

/** Non-interactive route map; without a maps key, the route as text. */
export function RouteMapPreview(props: RouteMapPreviewProps) {
  return nativeMapsAvailable ? <NativeRouteMapPreview {...props} /> : <RouteMapPreviewFallback {...props} />;
}

function NativeRouteMapPreview({ pickup, dropoff }: RouteMapPreviewProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const fit = useCallback(() => {
    if (!ready) return;
    map.current?.fitToCoordinates([pickup, dropoff], {
      edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
      animated: false,
    });
  }, [pickup, dropoff, ready]);
  useEffect(fit, [fit]);

  return (
    <View style={styles.container}>
      <View style={styles.map} pointerEvents="none" accessibilityLabel={`Route from ${pickup.name} to ${dropoff.name}`} accessible>
        <MapView
          ref={map}
          style={StyleSheet.absoluteFill}
          provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
          initialRegion={{ ...pickup, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
          onMapReady={() => setReady(true)}
          onLayout={fit}
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          toolbarEnabled={false}
          showsCompass={false}
        >
          <Polyline coordinates={[pickup, dropoff]} strokeColor={colors.primary} strokeWidth={3} />
          <Marker coordinate={pickup} title="Pickup" description={pickup.name} pinColor={colors.primary} />
          <Marker coordinate={dropoff} title="Drop-off" description={dropoff.name} pinColor={colors.accent} />
        </MapView>
      </View>
      <Text variant="caption" tone="muted" style={styles.caption}>Pickup → Drop-off · Straight-line preview</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  map: { height: 200, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surfaceSunken },
  caption: { paddingHorizontal: spacing.xs },
});
