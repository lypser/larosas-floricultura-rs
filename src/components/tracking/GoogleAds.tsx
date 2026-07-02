import { useEffect, useState } from "react";
import { GOOGLE_ADS_ID as STATIC_ADS_ID, GA4_ID } from "@/config/tracking";
import { supabase } from "@/integrations/supabase/client";

const FLAG = "__gads_loaded__";

export function GoogleAds() {
  const [adsId, setAdsId] = useState<string>(STATIC_ADS_ID || "");

  // Busca o ID dinâmico salvo no painel administrativo (site_settings.google_ads_id)
  useEffect(() => {
    let cancelled = false;
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "google_ads_id")
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        const v = (data?.value as any);
        const id = typeof v === "string" ? v : v?.value ?? "";
        if (id && /^AW-\d+$/.test(id)) setAdsId(id);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!adsId) return;
    if (typeof window === "undefined") return;
    if ((window as any)[FLAG] === adsId) return;
    (window as any)[FLAG] = adsId;

    window.dataLayer = window.dataLayer || [];
    function gtag(...args: unknown[]) {
      (window.dataLayer as unknown[]).push(args);
    }
    (window as any).gtag = (window as any).gtag || gtag;

    if (!GA4_ID) {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${adsId}`;
      document.head.appendChild(s);
      (window as any).gtag("js", new Date());
    }
    (window as any).gtag("config", adsId);
  }, [adsId]);

  return null;
}
