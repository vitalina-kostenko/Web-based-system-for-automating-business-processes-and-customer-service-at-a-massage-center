// Нейтральний ілюстрований аватар (ініціали на м'якому градієнті) для майстрів без фото.

function hash(text: string) {
  let h = 0;
  for (const char of text) h = (h * 31 + char.charCodeAt(0)) >>> 0;
  return h;
}

const palettes = [
  ["#cfe8df", "#7fb7a4"],
  ["#f3dfd2", "#d9a48a"],
  ["#dfe3f5", "#8f9bd1"],
  ["#f1e6c8", "#c9a75c"],
  ["#e6dcef", "#a98bc4"],
  ["#d6ebf1", "#6fa9bb"],
];

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function avatarSvg(name: string, size = 256) {
  const [from, to] = palettes[hash(name) % palettes.length];
  const text = initialsOf(name).replace(/[<>&"]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><circle cx="50" cy="40" r="17" fill="#ffffff" opacity=".45"/><path d="M18 92c4-18 17-27 32-27s28 9 32 27" fill="#ffffff" opacity=".45"/><text x="50" y="57" text-anchor="middle" font-family="system-ui,sans-serif" font-size="22" font-weight="600" fill="#1f3b33" opacity=".75">${text}</text></svg>`;
}

/** Перевіряє, що байти справді є зображенням дозволеного типу (а не будь-який файл з підміненим типом). */
export function sniffImage(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return "image/webp";
  }
  return null;
}
