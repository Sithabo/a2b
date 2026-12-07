import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Native maps need a Google Maps key on Android (GOOGLE_MAPS_ANDROID_API_KEY in
 * app.config.js); without one the Maps SDK crashes the app when a map opens.
 * Map screens fall back to their no-map versions when this is false.
 *
 * Release builds strip the key itself from the runtime config, so app.config.js
 * records whether one was set in `extra.androidMapsConfigured`.
 */
export const nativeMapsAvailable =
  Platform.OS !== "android" || Constants.expoConfig?.extra?.androidMapsConfigured === true;
