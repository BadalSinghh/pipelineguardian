import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { useReducedMotion } from "motion/react";

const BOOT_STORAGE_KEY = "pg_boot_seen_v2";
const BOOT_DURATION_MS = 2250;

interface BootContextValue {
  isBooting: boolean;
  triggerLogoBoot: () => void;
  dismissBoot: () => void;
}

const BootContext = createContext<BootContextValue | null>(null);

export function BootProvider({ children }: { children: ReactNode }) {
  const prefersReduced = useReducedMotion();
  const navigate = useNavigate();
  const timerRef = useRef<number | null>(null);
  const navTimerRef = useRef<number | null>(null);

  const [isBooting, setIsBooting] = useState(() => {
    if (typeof window === "undefined") return false;
    return !window.sessionStorage.getItem(BOOT_STORAGE_KEY);
  });

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isBooting) return;
    if (prefersReduced) {
      window.sessionStorage.setItem(BOOT_STORAGE_KEY, "1");
      setIsBooting(false);
      return;
    }

    timerRef.current = window.setTimeout(() => {
      window.sessionStorage.setItem(BOOT_STORAGE_KEY, "1");
      setIsBooting(false);
    }, BOOT_DURATION_MS);

    return clearTimers;
  }, [isBooting, prefersReduced, clearTimers]);

  const dismissBoot = useCallback(() => {
    clearTimers();
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(BOOT_STORAGE_KEY, "1");
    }
    setIsBooting(false);
  }, [clearTimers]);

  const triggerLogoBoot = useCallback(() => {
    // Prevent duplicate transitions if already booting
    if (isBooting) return;

    if (prefersReduced) {
      navigate("/");
      return;
    }

    clearTimers();
    setIsBooting(true);

    // Navigate behind the overlay while the traces resolve so homepage fades in seamlessly
    navTimerRef.current = window.setTimeout(() => {
      navigate("/");
    }, 900);

    timerRef.current = window.setTimeout(() => {
      window.sessionStorage.setItem(BOOT_STORAGE_KEY, "1");
      setIsBooting(false);
    }, BOOT_DURATION_MS);
  }, [isBooting, prefersReduced, navigate, clearTimers]);

  return (
    <BootContext value={{ isBooting, triggerLogoBoot, dismissBoot }}>
      {children}
    </BootContext>
  );
}

export function useBoot() {
  const ctx = use(BootContext);
  if (!ctx) throw new Error("useBoot must be used within BootProvider");
  return ctx;
}
