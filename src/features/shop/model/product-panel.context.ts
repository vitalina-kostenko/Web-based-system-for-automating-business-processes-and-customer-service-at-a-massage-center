"use client";

import { createContext } from "react";

// constant
export const PanelContext = createContext<{ openId: string | null; toggle: (id: string) => void } | null>(null);
