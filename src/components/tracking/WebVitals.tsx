import { useEffect } from "react";

/**
 * Estrutura preparada para Core Web Vitals (LCP, CLS, INP, FCP, TTFB).
 * Não envia dados ainda — apenas observa silenciosamente em DEV.
 */
export function WebVitals() {
  useEffect(() => {
    if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") return;
    try {
      const po = new PerformanceObserver(() => {
        /* noop — preparado para envio futuro */
      });
      po.observe({ type: "largest-contentful-paint", buffered: true });
      return () => po.disconnect();
    } catch {
      /* noop */
    }
  }, []);
  return null;
}
