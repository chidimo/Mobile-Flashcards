/**
 * The Web OAuth client from the Mobile Flashcards Google Cloud project (the same project as the app, so both
 * see the same Drive app folder). It is public: the same ID ships inside the app. Override with
 * PUBLIC_GOOGLE_WEB_CLIENT_ID. The site's origins must be listed on this client in Google Cloud.
 */
export const googleClientId: string =
  import.meta.env.PUBLIC_GOOGLE_WEB_CLIENT_ID ??
  "822989325095-364hsoglofv3ksf6qm3inl0ksb4mjm5i.apps.googleusercontent.com";
