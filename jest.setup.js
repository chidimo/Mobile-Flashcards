// The real module needs a native binding, which jest doesn't have.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

// Components that read safe-area insets (the modal) need the library's own jest mock.
jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);

// The real module needs its native binding; sync tests inject a fake port instead.
jest.mock("@react-native-google-signin/google-signin", () => ({
  GoogleSignin: {},
  isErrorWithCode: () => false,
  isSuccessResponse: () => false,
  statusCodes: {},
}));
