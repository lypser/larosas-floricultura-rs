import { IS_DEV } from "@/config/tracking";

type GtagFn = (...args: unknown[]) => void;

declare global {
  interface Window {
    gtag?: GtagFn;
    dataLayer?: unknown[];
  }
}

function hasGtag(): boolean {
  return typeof window !== "undefined" && typeof window.gtag === "function";
}

function devLog(...args: unknown[]) {
  if (IS_DEV && typeof console !== "undefined") {
    console.debug("[tracking]", ...args);
  }
}

function event(name: string, params: Record<string, unknown> = {}) {
  devLog(name, params);
  if (!hasGtag()) return;
  try {
    window.gtag!("event", name, params);
  } catch {
    /* noop */
  }
}

export function trackPageView(path?: string, title?: string) {
  const page_path =
    path ?? (typeof window !== "undefined" ? window.location.pathname + window.location.search : undefined);
  const page_title = title ?? (typeof document !== "undefined" ? document.title : undefined);
  event("page_view", { page_path, page_title, page_location: typeof window !== "undefined" ? window.location.href : undefined });
}

export function trackWhatsappClick(href?: string) {
  event("whatsapp_click", { link_url: href });
}
export function trackPhoneClick(href?: string) {
  event("phone_click", { link_url: href });
}
export function trackEmailClick(href?: string) {
  event("email_click", { link_url: href });
}
export function trackFormSubmit(formName?: string) {
  event("form_submit", { form_name: formName });
}
export function trackConversion(sendTo: string, params: Record<string, unknown> = {}) {
  event("conversion", { send_to: sendTo, ...params });
}
export function trackPurchase(params: Record<string, unknown>) {
  event("purchase", params);
}
export function trackButtonClick(nome: string) {
  event("button_click", { button_name: nome });
}
export function trackViewItem(nome: string) {
  event("view_item", { item_name: nome });
}
export function trackLead(params: Record<string, unknown> = {}) {
  event("generate_lead", params);
}
