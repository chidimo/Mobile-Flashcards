import { AuthError } from "./oauth";

/** Read and write only the app's own hidden folder in Drive. */
export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata";

/** The bits of Google sign-in the session needs, so it can be tested without the native module. */
export type GooglePort = {
  configure: (options: {
    webClientId: string;
    iosClientId?: string;
    scopes: string[];
  }) => void;
  /** Throws if Google Play services is missing (Android). */
  checkAvailable: () => Promise<void>;
  /** Opens the account picker. False when the person backs out. */
  signIn: () => Promise<boolean>;
  /** Asks for more access. False when the person says no. */
  addScopes: (scopes: string[]) => Promise<boolean>;
  hasPreviousSignIn: () => boolean;
  /** Back in with the last account, without a prompt. False if there isn't one. */
  signInSilently: () => Promise<boolean>;
  getAccessToken: () => Promise<string>;
  /** Drops a cached token so the next getAccessToken fetches a new one (Android). */
  clearAccessToken: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

type Options = { webClientId: string; iosClientId?: string };

/** One Google account's access to Drive: sign in, silent return, token, sign out. */
export const createGoogleSession = (
  port: GooglePort,
  { webClientId, iosClientId }: Options,
) => {
  let configured = false;
  const configure = () => {
    if (configured) return;
    port.configure({ webClientId, iosClientId, scopes: [DRIVE_SCOPE] });
    configured = true;
  };

  return {
    async signIn() {
      configure();
      await port.checkAvailable();
      if (!(await port.signIn())) throw new AuthError("Sign-in was cancelled.");
      // Sign-in alone doesn't grant Drive on Android; this asks for the app folder.
      if (!(await port.addScopes([DRIVE_SCOPE]))) {
        throw new AuthError(
          "Drive access wasn't allowed. The app only uses its own hidden folder.",
        );
      }
    },

    async restore() {
      configure();
      return port.hasPreviousSignIn() && (await port.signInSilently());
    },

    /** The library keeps the token fresh; `force` throws the cached one away first. */
    async getToken(force = false) {
      configure();
      const token = await port.getAccessToken();
      if (!force) return token;
      await port.clearAccessToken(token);
      return port.getAccessToken();
    },

    signOut: () => port.signOut(),
  };
};
