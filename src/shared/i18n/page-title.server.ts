import type { Metadata } from "next";
import { getT } from "@/shared/i18n/get-t.server";

export function titled(key: string) {
  return async (): Promise<Metadata> => ({ title: (await getT())(key) });
}
