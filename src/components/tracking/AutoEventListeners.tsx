import { useEffect } from "react";
import {
  trackEmailClick,
  trackFormSubmit,
  trackPageView,
  trackPhoneClick,
  trackWhatsappClick,
} from "@/utils/tracking";

function findAnchor(target: EventTarget | null): HTMLAnchorElement | null {
  let el = target as HTMLElement | null;
  while (el && el !== document.body) {
    if (el.tagName === "A") return el as HTMLAnchorElement;
    el = el.parentElement;
  }
  return null;
}

export function AutoEventListeners() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const onClick = (e: MouseEvent) => {
      const a = findAnchor(e.target);
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (!href) return;
      if (href.includes("wa.me") || href.includes("api.whatsapp.com")) {
        trackWhatsappClick(href);
      } else if (href.startsWith("tel:")) {
        trackPhoneClick(href);
      } else if (href.startsWith("mailto:")) {
        trackEmailClick(href);
      }
    };

    const onSubmit = (e: Event) => {
      const form = e.target as HTMLFormElement | null;
      const name = form?.getAttribute("name") || form?.id || undefined;
      trackFormSubmit(name);
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);

    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  // SPA pageview: observa mudanças de URL (pushState/replaceState/popstate).
  useEffect(() => {
    if (typeof window === "undefined") return;
    let last = window.location.pathname + window.location.search;
    const fire = () => {
      const cur = window.location.pathname + window.location.search;
      if (cur !== last) {
        last = cur;
        trackPageView(cur);
      }
    };
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function (...args) {
      const r = origPush.apply(this, args as any);
      queueMicrotask(fire);
      return r;
    };
    history.replaceState = function (...args) {
      const r = origReplace.apply(this, args as any);
      queueMicrotask(fire);
      return r;
    };
    window.addEventListener("popstate", fire);

    // Initial pageview
    trackPageView();

    return () => {
      history.pushState = origPush;
      history.replaceState = origReplace;
      window.removeEventListener("popstate", fire);
    };
  }, []);

  return null;
}
