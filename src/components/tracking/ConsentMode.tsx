import { useEffect } from "react";
import { CONSENT_MODE_ENABLED } from "@/config/tracking";

/**
 * Google Consent Mode v2 — estrutura preparada, desabilitada por padrão.
 * Ative em src/config/tracking.ts quando as permissões estiverem definidas.
 */
export function ConsentMode() {
  useEffect(() => {
    if (!CONSENT_MODE_ENABLED) return;
    if (typeof window === "undefined") return;

    window.dataLayer = window.dataLayer || [];
    function gtag(...args: unknown[]) {
      (window.dataLayer as unknown[]).push(args);
    }
    (window as any).gtag = (window as any).gtag || gtag;

    (window as any).gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
      functionality_storage: "granted",
      security_storage: "granted",
      wait_for_update: 500,
    });
  }, []);
  return null;
}
