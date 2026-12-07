import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  LoaderCircle,
  Wifi,
  WifiOff,
} from "lucide-react";

export type CacheStatus = "loading" | "ready" | "unsupported" | "error";
export type AppScreen = "landing" | "workspace";

const serviceWorkerErrorEvent = "zerokit:service-worker-error";

interface ConnectionBannerProps {
  screen: AppScreen;
  onCacheStatusChange: (status: CacheStatus) => void;
  onEnterWorkspace: () => void;
  onReturnHome: () => void;
}

export function ConnectionBanner({
  screen,
  onCacheStatusChange,
  onEnterWorkspace,
  onReturnHome,
}: ConnectionBannerProps) {
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine,
  );
  const [cacheStatus, setCacheStatus] = useState<CacheStatus>("loading");

  useEffect(() => {
    const reportCacheStatus = (status: CacheStatus) => {
      setCacheStatus(status);
      onCacheStatusChange(status);
    };
    const handleServiceWorkerError = () => reportCacheStatus("error");
    const updateNetworkStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateNetworkStatus);
    window.addEventListener("offline", updateNetworkStatus);

    if (!("serviceWorker" in navigator)) {
      reportCacheStatus("unsupported");
      window.addEventListener(serviceWorkerErrorEvent, handleServiceWorkerError);
      return () => {
        window.removeEventListener("online", updateNetworkStatus);
        window.removeEventListener("offline", updateNetworkStatus);
        window.removeEventListener(
          serviceWorkerErrorEvent,
          handleServiceWorkerError,
        );
      };
    }

    const serviceWorker = navigator.serviceWorker;
    const updateCacheStatus = () => {
      if (serviceWorker.controller) {
        reportCacheStatus("ready");
      }
    };

    serviceWorker.addEventListener("controllerchange", updateCacheStatus);
    window.addEventListener(
      serviceWorkerErrorEvent,
      handleServiceWorkerError,
    );
    updateCacheStatus();

    void serviceWorker.ready
      .then((registration) => {
        if (registration.active && serviceWorker.controller) {
          reportCacheStatus("ready");
        }
      })
      .catch((error: unknown) => {
        console.error("ZeroKit could not confirm Service Worker readiness.", error);
        reportCacheStatus("error");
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
  }, [onCacheStatusChange]);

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
    <header className={`topbar topbar--${screen}`}>
      <a className="skip-link" href="#top">
        Skip to content
      </a>
      <a
        className="brand"
        href="#field-manual"
        aria-label="ZeroKit home"
        onClick={(event) => {
          event.preventDefault();
          onReturnHome();
        }}
      >
        <img className="brand-mark" src="/zerokit-logo.svg" alt="" />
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
      {screen === "landing" && (
        <button
          type="button"
          className="topbar-enter"
          onClick={onEnterWorkspace}
        >
          Enter Workspace →
        </button>
      )}
    </header>
  );
}