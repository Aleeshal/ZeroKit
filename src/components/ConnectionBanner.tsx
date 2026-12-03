import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  LoaderCircle,
  Wifi,
  WifiOff,
} from "lucide-react";
import logoUrl from "../../docs/assets/images/zerokit logo.svg";

type CacheStatus = "loading" | "ready" | "unsupported" | "error";

const serviceWorkerErrorEvent = "zerokit:service-worker-error";

export function ConnectionBanner() {
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine,
  );
  const [cacheStatus, setCacheStatus] = useState<CacheStatus>("loading");

  useEffect(() => {
    const updateNetworkStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateNetworkStatus);
    window.addEventListener("offline", updateNetworkStatus);

    if (!("serviceWorker" in navigator)) {
      setCacheStatus("unsupported");
      window.addEventListener(serviceWorkerErrorEvent, handleRegistrationError);
      return () => {
        window.removeEventListener("online", updateNetworkStatus);
        window.removeEventListener("offline", updateNetworkStatus);
        window.removeEventListener(
          serviceWorkerErrorEvent,
          handleRegistrationError,
        );
      };
    }

    const serviceWorker = navigator.serviceWorker;
    const updateCacheStatus = () => {
      if (serviceWorker.controller) {
        setCacheStatus("ready");
      }
    };

    const handleServiceWorkerError = () => setCacheStatus("error");

    serviceWorker.addEventListener("controllerchange", updateCacheStatus);
    window.addEventListener(
      serviceWorkerErrorEvent,
      handleServiceWorkerError,
    );
    updateCacheStatus();

    void serviceWorker.ready
      .then((registration) => {
        if (registration.active && serviceWorker.controller) {
          setCacheStatus("ready");
        }
      })
      .catch((error: unknown) => {
        console.error("ZeroKit could not confirm Service Worker readiness.", error);
        setCacheStatus("error");
      });

    return () => {
      window.removeEventListener("online", updateNetworkStatus);
      window.removeEventListener("offline", updateNetworkStatus);
      serviceWorker.removeEventListener("controllerchange", updateCacheStatus);
      window.removeEventListener(
        serviceWorkerErrorEvent,
        handleServiceWorkerError,
      );
    };
  }, []);

  function handleRegistrationError() {
    setCacheStatus("error");
  }

  const cacheLabel = {
    loading: "Caching Assets",
    ready: "Offline Cached",
    unsupported: "Cache unavailable",
    error: "Cache unavailable",
  }[cacheStatus];

  const CacheIcon =
    cacheStatus === "ready"
      ? Check
      : cacheStatus === "loading"
        ? LoaderCircle
        : AlertTriangle;

  return (
    <header className="topbar">
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <a className="brand" href="#top" aria-label="ZeroKit home">
        <img className="brand-mark" src={logoUrl} alt="" />
        <span>ZeroKit</span>
      </a>
      <div className="status-readouts" aria-label="Device and cache status">
        <div
          className={`status-pill ${isOnline ? "status-pill--online" : "status-pill--offline"}`}
          role="status"
          aria-live="polite"
        >
          {isOnline ? <Wifi aria-hidden="true" /> : <WifiOff aria-hidden="true" />}
          <span>Network</span>
          <strong>{isOnline ? "Online" : "Zero-Signal Mode"}</strong>
        </div>
        <div
          className={`status-pill status-pill--${cacheStatus}`}
          role="status"
          aria-live="polite"
          title={
            cacheStatus === "ready"
              ? "The active Service Worker controls this page."
              : undefined
          }
        >
          <CacheIcon
            aria-hidden="true"
            className={cacheStatus === "loading" ? "spin" : undefined}
          />
          <span>Shell</span>
          <strong>{cacheLabel}</strong>
        </div>
      </div>
    </header>
  );
}