"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import posthog from "posthog-js";

// Browser analytics. Mounted only for signed-in users who accepted the welcome page.
// No autocapture and no session recording: pages show resume details, names and drafts.
export function PostHogProvider({ apiKey, host, userId }: { apiKey: string; host: string; userId: string }) {
  const pathname = usePathname();

  useEffect(() => {
    if (posthog.__loaded) return;
    posthog.init(apiKey, {
      api_host: host,
      autocapture: false,
      disable_session_recording: true,
      capture_pageview: false,
      capture_pageleave: true,
      person_profiles: "identified_only",
    });
    posthog.identify(userId);
  }, [apiKey, host, userId]);

  useEffect(() => {
    if (posthog.__loaded) posthog.capture("$pageview", { $current_url: window.location.origin + pathname });
  }, [pathname]);

  return null;
}
