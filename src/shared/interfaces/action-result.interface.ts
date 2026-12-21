// interface
export type ActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };

// utils
export const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
