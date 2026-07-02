/**
 * IDs de rastreamento. Deixe em branco para desabilitar.
 * Preencha apenas o que for usar:
 *   GTM_ID:      "GTM-XXXXXXX"
 *   GA4_ID:      "G-XXXXXXXXXX"
 *   GOOGLE_ADS_ID: "AW-XXXXXXXX"
 */
export const GTM_ID = "";
export const GA4_ID = "";
export const GOOGLE_ADS_ID = "";

// Futuras integrações — basta informar o ID.
export const META_PIXEL_ID = "";
export const MICROSOFT_CLARITY_ID = "";
export const MICROSOFT_ADS_ID = "";
export const TIKTOK_PIXEL_ID = "";
export const LINKEDIN_INSIGHT_ID = "";

// Consent Mode v2 — desabilitado até configurar permissões.
export const CONSENT_MODE_ENABLED = false;

export const IS_DEV =
  typeof import.meta !== "undefined" && (import.meta as any).env?.DEV === true;
