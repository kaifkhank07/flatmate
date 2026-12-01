"use client";

import { useEffect } from "react";
import { useMobileNavbarStore } from "@/store/useMobileNavbarStore";

const SCRIPT_ID = "messenger-widget-b";
const HIDE_STYLE_ID = "botpenguin-hidden-style";

export default function ChatBot() {
  const botKey = process.env.NEXT_PUBLIC_BOTPENGUIN_KEY;

  const isMobileNavbarVisible = useMobileNavbarStore((s) => s.isMobileNavbarVisible);
  const mobileNavbarHeight = useMobileNavbarStore((s) => s.mobileNavbarHeight);
  const stickyContactOffset = useMobileNavbarStore((s) => s.stickyContactOffset);

  const navBottom = isMobileNavbarVisible ? mobileNavbarHeight : 0;
  const totalOffset = navBottom + stickyContactOffset;

  const mobileBottom =
    totalOffset > 0
      ? `${totalOffset + 16}px`
      : "calc(16px + env(safe-area-inset-bottom, 0px))";

  useEffect(() => {
    if (!botKey) return;

    // Remove hidden style if previously applied when navigating away from public pages
    const existingHideStyle = document.getElementById(HIDE_STYLE_ID);
    if (existingHideStyle) {
      existingHideStyle.remove();
    }

    // Check if BotPenguin script already exists, if not create and inject it
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = "https://cdn.botpenguin.com/website-bot.js";
      script.defer = true;
      script.textContent = botKey;
      document.body.appendChild(script);
    }

    // Ensure elements are visible if already created
    const launcher = document.getElementById("botpenguin-launcher-12");
    const root = document.querySelector("botpenguin-root") as HTMLElement | null;
    if (launcher) launcher.style.removeProperty("display");
    if (root) root.style.removeProperty("display");

    return () => {
      // When leaving public pages, hide the BotPenguin widget
      const currentLauncher = document.getElementById("botpenguin-launcher-12");
      const currentMessenger = document.getElementById("BotPenguin-messenger");
      const currentRoot = document.querySelector("botpenguin-root") as HTMLElement | null;

      if (currentLauncher) currentLauncher.style.setProperty("display", "none", "important");
      if (currentMessenger) currentMessenger.style.setProperty("display", "none", "important");
      if (currentRoot) currentRoot.style.setProperty("display", "none", "important");

      // Inject style to guarantee any asynchronously loaded BotPenguin elements remain hidden on non-public pages
      if (!document.getElementById(HIDE_STYLE_ID)) {
        const style = document.createElement("style");
        style.id = HIDE_STYLE_ID;
        style.textContent = `
          #botpenguin-launcher-12,
          #BotPenguin-messenger,
          botpenguin-root {
            display: none !important;
          }
        `;
        document.head.appendChild(style);
      }
    };
  }, [botKey]);

  if (!botKey) return null;

  return (
    // <style>{`
    //   @media (max-width: 1023px) {
    //     #botpenguin-launcher-12 {
    //       bottom: ${mobileBottom} !important;
    //       transition: bottom 0.35s cubic-bezier(0, 0, 0.2, 1) !important;
    //     }
    //   }
    // `}</style>


    <style>{`
  /* Reduce chatbot icon size */
  #botpenguin-launcher-12 {
    transform: scale(0.75) !important;
    transform-origin: bottom right !important;
  }

  /* Hide greeting by default and match its size to the icon */
  #botpenguin-launcher-text-12 {
    transform: scale(0.85) !important;
    transform-origin: bottom right !important;
    opacity: 0 !important;
    visibility: hidden !important;
    transition: opacity 0.2s ease, visibility 0.2s ease !important;
  }

  /* Show greeting on desktop hover */
  @media (min-width: 1024px) {
    body:has(#botpenguin-launcher-12:hover) #botpenguin-launcher-text-12 {
      opacity: 1 !important;
      visibility: visible !important;
    }
  }

  /* Hide greeting on mobile */
  @media (max-width: 1023px) {
    #botpenguin-launcher-text-12 {
      display: none !important;
    }

    #botpenguin-launcher-12 {
      bottom: ${mobileBottom} !important;
      transition: bottom 0.35s cubic-bezier(0, 0, 0.2, 1) !important;
    }
  }
`}</style>
  );
}
