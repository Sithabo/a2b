import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Native maps need a Google Maps key on Android (GOOGLE_MAPS_ANDROID_API_KEY in
 * app.config.js); without one the Maps SDK crashes the app when a map opens.
 * Map screens fall back to their no-map versions when this is false.
 */
export const nativeMapsAvailable =
  Platform.OS !== "android" || !!Constants.expoConfig?.android?.config?.googleMaps?.apiKey;
