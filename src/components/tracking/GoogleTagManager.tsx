import { useEffect } from "react";
import { GTM_ID } from "@/config/tracking";

const FLAG = "__gtm_loaded__";

export function GoogleTagManager() {
  useEffect(() => {
    if (!GTM_ID) return;
    if (typeof window === "undefined") return;
    if ((window as any)[FLAG]) return;
    (window as any)[FLAG] = true;

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(s);

    // noscript iframe fallback
    const ns = document.createElement("noscript");
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.googletagmanager.com/ns.html?id=${GTM_ID}`;
    iframe.height = "0";
    iframe.width = "0";
    iframe.style.display = "none";
    iframe.style.visibility = "hidden";
    ns.appendChild(iframe);
    document.body.insertBefore(ns, document.body.firstChild);
  }, []);
  return null;
}
