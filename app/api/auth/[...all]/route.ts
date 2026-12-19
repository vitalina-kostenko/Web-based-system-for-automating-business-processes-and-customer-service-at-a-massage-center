import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/shared/services/auth/auth.config";

export const { GET, POST } = toNextJsHandler(auth);
