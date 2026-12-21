"use client";
import { useEffect } from "react";

export const SOURCE_KEY = "jp_src";
const RE = /^[a-z0-9][a-z0-9.:-]{0,59}$/;

/**
 * Remembers, for this browser tab, which channel brought the visitor: the ?src= tag of a shared link,
 * or else the site they came from. Read again by the enquiry form. Nothing personal is stored.
 */
export function SourceCapture() {
  useEffect(() => {
    try {
      const src = new URLSearchParams(window.location.search).get("src")?.toLowerCase();
      if (src && RE.test(src)) {
        sessionStorage.setItem(SOURCE_KEY, src);
        return;
      }
      if (sessionStorage.getItem(SOURCE_KEY)) return;
      const ref = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : "";
      if (ref && ref !== window.location.hostname) sessionStorage.setItem(SOURCE_KEY, `ref:${ref}`.slice(0, 60));
    } catch {
      // Storage blocked: the enquiry is still sent, without a channel.
    }
  }, []);
  return null;
}

export function readSource(): string | null {
  try {
    const v = sessionStorage.getItem(SOURCE_KEY);
    return v && RE.test(v) ? v : null;
  } catch {
    return null;
  }
}
