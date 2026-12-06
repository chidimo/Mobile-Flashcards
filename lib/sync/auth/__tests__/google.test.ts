import { createGoogleSession, DRIVE_SCOPE, GooglePort } from "../google";

type MockPort = { [K in keyof GooglePort]: jest.Mock };

const port = (over: Partial<MockPort> = {}): MockPort => ({
  configure: jest.fn(),
  checkAvailable: jest.fn(async () => undefined),
  signIn: jest.fn(async () => true),
  addScopes: jest.fn(async () => true),
  hasPreviousSignIn: jest.fn(() => true),
  signInSilently: jest.fn(async () => true),
  getAccessToken: jest.fn(async () => "token"),
  clearAccessToken: jest.fn(async () => undefined),
  signOut: jest.fn(async () => undefined),
  ...over,
});

const make = (p: MockPort) =>
  createGoogleSession(p as GooglePort, {
    webClientId: "web-id",
    iosClientId: "ios-id",
  });

describe("Google session sign-in", () => {
  it("configures once with the Drive app-folder scope, signs in and asks for Drive", async () => {
    const p = port();
    const session = make(p);

    await session.signIn();
    await session.signIn();

    expect(p.configure).toHaveBeenCalledTimes(1);
    expect(p.configure).toHaveBeenCalledWith({
      webClientId: "web-id",
      iosClientId: "ios-id",
      scopes: [DRIVE_SCOPE],
    });
    expect(DRIVE_SCOPE).toBe("https://www.googleapis.com/auth/drive.appdata");
    expect(p.addScopes).toHaveBeenCalledWith([DRIVE_SCOPE]);
  });

  it("says so when the person backs out of the account picker, asking for nothing more", async () => {
    const p = port({ signIn: jest.fn(async () => false) });

    await expect(make(p).signIn()).rejects.toThrow("cancelled");
    expect(p.addScopes).not.toHaveBeenCalled();
  });

  it("explains when Drive access is refused", async () => {
    const p = port({ addScopes: jest.fn(async () => false) });
    await expect(make(p).signIn()).rejects.toThrow(
      "Drive access wasn't allowed",
    );
  });

  it("stops before the picker when Play services is missing", async () => {
    const p = port({
      checkAvailable: jest.fn(async () => {
        throw new Error("Google Play services is missing");
      }),
    });

    await expect(make(p).signIn()).rejects.toThrow("Play services");
    expect(p.signIn).not.toHaveBeenCalled();
  });
});

describe("Google session restore and token", () => {
  it("comes back silently when there was a previous sign-in", async () => {
    expect(await make(port()).restore()).toBe(true);
  });

  it("doesn't try silently when there was no previous sign-in", async () => {
    const p = port({ hasPreviousSignIn: jest.fn(() => false) });

    expect(await make(p).restore()).toBe(false);
    expect(p.signInSilently).not.toHaveBeenCalled();
  });

  it("reports false when the silent sign-in finds no account", async () => {
    expect(
      await make(
        port({ signInSilently: jest.fn(async () => false) }),
      ).restore(),
    ).toBe(false);
  });

  it("returns the access token", async () => {
    const p = port();
    expect(await make(p).getToken()).toBe("token");
    expect(p.clearAccessToken).not.toHaveBeenCalled();
  });

  it("drops the cached token and fetches a new one when forced", async () => {
    const p = port({
      getAccessToken: jest
        .fn()
        .mockResolvedValueOnce("old")
        .mockResolvedValueOnce("new"),
    });

    expect(await make(p).getToken(true)).toBe("new");
    expect(p.clearAccessToken).toHaveBeenCalledWith("old");
  });

  it("signs out", async () => {
    const p = port();
    await make(p).signOut();
    expect(p.signOut).toHaveBeenCalled();
  });
});
