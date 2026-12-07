/**
 * Extends app.json with values that come from the environment.
 *
 * GOOGLE_MAPS_ANDROID_API_KEY: the "a2b-android" key (Maps SDK for Android only,
 * restricted to this package and its signing certificates). Set it in .env for
 * local builds and as an EAS environment variable for store builds. Without it
 * the app still builds, and map screens fall back to their no-map versions.
 */
const mapsKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? "";

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    // Release builds strip the maps key from the runtime config, so lib/maps.ts
    // reads this flag to know whether the native map can be shown
    androidMapsConfigured: mapsKey !== "",
  },
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: { apiKey: mapsKey },
    },
  },
  plugins: [
    ...config.plugins,
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Allow A2B to use your location to set a pickup or drop-off point on the map.",
        isAndroidBackgroundLocationEnabled: false,
        isIosBackgroundLocationEnabled: false,
      },
    ],
  ],
});
