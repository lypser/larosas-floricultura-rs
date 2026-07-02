import { useEffect } from "react";
import { GA4_ID } from "@/config/tracking";

const FLAG = "__ga4_loaded__";

export function GoogleAnalytics() {
  useEffect(() => {
    if (!GA4_ID) return;
    if (typeof window === "undefined") return;
    if ((window as any)[FLAG]) return;
    (window as any)[FLAG] = true;

    window.dataLayer = window.dataLayer || [];
    function gtag(...args: unknown[]) {
      (window.dataLayer as unknown[]).push(args);
    }
    (window as any).gtag = (window as any).gtag || gtag;

    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
    document.head.appendChild(s);

    (window as any).gtag("js", new Date());
    (window as any).gtag("config", GA4_ID, { send_page_view: true });
    (window as any).gtag("event", "session_start");
  }, []);
  return null;
}
