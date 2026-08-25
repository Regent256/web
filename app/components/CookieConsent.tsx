"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

declare global {
  interface Window {
    dataLayer: unknown[];
  }
}

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;
const CONSENT_KEY = "cookie-consent";

type Consent = "granted" | "denied" | null;

function updateConsent(value: "granted" | "denied") {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(["consent", "update", { analytics_storage: value }]);
}

export default function CookieConsent() {
  const [consent, setConsent] = useState<Consent>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Jednorázové čtení localStorage po připojení komponenty — na serveru
    // localStorage neexistuje, proto to nejde vyřešit jinak než v efektu.
    const stored = localStorage.getItem(CONSENT_KEY) as Consent;
    if (stored === "granted") {
      updateConsent("granted");
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(stored);
    setReady(true);
  }, []);

  function choose(value: "granted" | "denied") {
    localStorage.setItem(CONSENT_KEY, value);
    updateConsent(value);
    setConsent(value);
  }

  return (
    <>
      {/*
        GA4/GTM se načítají vždy — díky Consent Mode v2 (výchozí "denied"
        signál je nastaven v layout.tsx dřív, než se tyto skripty stihnou
        spustit) posílají bez souhlasu jen anonymní "cookieless" data, žádné
        cookies. Po kliknutí na "Souhlasím" se přepnou na plný režim.
      */}
      {GA_MEASUREMENT_ID && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}');
            `}
          </Script>
        </>
      )}

      {GTM_ID && (
        <Script id="gtm-init" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${GTM_ID}');
          `}
        </Script>
      )}

      {ready && consent === null && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center justify-center gap-3 border-t border-zinc-200 bg-white/95 px-6 py-4 backdrop-blur dark:border-zinc-800 dark:bg-black/95">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Tento web používá Google Analytics ke sledování návštěvnosti.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => choose("denied")}
              className="rounded-full px-4 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
            >
              Odmítnout
            </button>
            <button
              onClick={() => choose("granted")}
              className="rounded-full bg-black px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              Souhlasím
            </button>
          </div>
        </div>
      )}
    </>
  );
}
