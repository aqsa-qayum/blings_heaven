declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackMetaEvent(
  eventName: "Lead" | "AddToCart" | "Purchase",
  params?: Record<string, string | number | boolean | null>,
) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") {
    return;
  }

  if (params) {
    window.fbq("track", eventName, params);
    return;
  }

  window.fbq("track", eventName);
}
