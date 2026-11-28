/**
 * Extends app.json with values that come from the environment.
 *
 * GOOGLE_MAPS_ANDROID_API_KEY: the "a2b-android" key (Maps SDK for Android only,
 * restricted to this package and its signing certificates). Set it in .env for
 * local builds and as an EAS environment variable for store builds. Without it
 * the app still builds, but maps show blank tiles.
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? "" },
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
