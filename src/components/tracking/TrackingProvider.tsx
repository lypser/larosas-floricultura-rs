import { ConsentMode } from "./ConsentMode";
import { GoogleTagManager } from "./GoogleTagManager";
import { GoogleAnalytics } from "./GoogleAnalytics";
import { GoogleAds } from "./GoogleAds";
import { AutoEventListeners } from "./AutoEventListeners";
import { WebVitals } from "./WebVitals";

/**
 * Ponto único de montagem da infraestrutura de rastreamento.
 * Não renderiza nada visível — apenas carrega scripts e listeners
 * quando os respectivos IDs estiverem configurados em src/config/tracking.ts.
 */
export function TrackingProvider() {
  return (
    <>
      <ConsentMode />
      <GoogleTagManager />
      <GoogleAnalytics />
      <GoogleAds />
      <AutoEventListeners />
      <WebVitals />
    </>
  );
}
