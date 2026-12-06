// app.json plus the Google sign-in plugin when an iOS client ID is set: iOS needs the ID reversed as a URL scheme
// ("123-abc.apps.googleusercontent.com" -> "com.googleusercontent.apps.123-abc"). Android needs no plugin.
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? "";
const iosUrlScheme =
  iosClientId &&
  `com.googleusercontent.apps.${iosClientId.replace(".apps.googleusercontent.com", "")}`;

module.exports = ({ config }) => ({
  ...config,
  plugins: iosUrlScheme
    ? [
        ...config.plugins,
        ["@react-native-google-signin/google-signin", { iosUrlScheme }],
      ]
    : config.plugins,
});
