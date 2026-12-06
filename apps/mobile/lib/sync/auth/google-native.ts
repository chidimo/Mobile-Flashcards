import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { GooglePort } from "./google";

/** The real Google sign-in module as the port the session uses. */
export const nativeGoogle: GooglePort = {
  configure: (options) => GoogleSignin.configure(options),

  async checkAvailable() {
    try {
      await GoogleSignin.hasPlayServices();
    } catch (error) {
      if (
        isErrorWithCode(error) &&
        error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE
      ) {
        throw new Error(
          "Google Play services is missing or out of date on this phone.",
        );
      }
      throw error;
    }
  },

  async signIn() {
    try {
      return isSuccessResponse(await GoogleSignin.signIn());
    } catch (error) {
      // A second tap while the picker is open.
      if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS)
        return false;
      throw error;
    }
  },

  async addScopes(scopes) {
    const response = await GoogleSignin.addScopes({ scopes });
    return response !== null && isSuccessResponse(response);
  },

  hasPreviousSignIn: () => GoogleSignin.hasPreviousSignIn(),

  async signInSilently() {
    return (await GoogleSignin.signInSilently()).type === "success";
  },

  async getAccessToken() {
    return (await GoogleSignin.getTokens()).accessToken;
  },

  async clearAccessToken(token) {
    await GoogleSignin.clearCachedAccessToken(token);
  },

  // Like olamma: a failed sign-out must not stop the person disconnecting.
  async signOut() {
    await GoogleSignin.signOut().catch(() => undefined);
  },
};
