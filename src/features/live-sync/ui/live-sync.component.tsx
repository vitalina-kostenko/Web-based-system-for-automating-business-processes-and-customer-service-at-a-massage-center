"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// interface
type LiveSyncProps = { intervalMs?: number };

const CHANNEL = "calma-sync";

/**
 * Синхронізація між пристроями й вкладками.
 * Поки сторінка відкрита, кожні 15 с і при поверненні у вкладку питаємо сервер про відбиток даних;
 * якщо він змінився, оновлюємо сторінку без перезавантаження. Інші вкладки цього браузера
 * дізнаються про зміну одразу через BroadcastChannel.
 */
export function LiveSync({ intervalMs = 15_000 }: LiveSyncProps) {
  const router = useRouter();
  const version = useRef<string | null>(null);

  useEffect(() => {
    let stopped = false;
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL) : null;

    async function check() {
      if (stopped || document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/sync", { cache: "no-store" });
        if (!response.ok) return;
        const { version: next } = (await response.json()) as { version: string };
        if (version.current && next !== version.current) {
          router.refresh();
          channel?.postMessage(next);
        }
        version.current = next;
      } catch {
        // офлайн: спробуємо наступного разу
      }
    }

    channel?.addEventListener("message", (event) => {
      if (event.data !== version.current) {
        version.current = event.data as string;
        router.refresh();
      }
    });
    const onVisible = () => void check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onVisible);
    const timer = window.setInterval(check, intervalMs);
    void check();
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onVisible);
      channel?.close();
    };
  }, [router, intervalMs]);

  return null;
}
