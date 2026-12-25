// constant
const EDGE = 8;

export function opensToLeft(root: HTMLElement | null, panelWidth: number) {
  if (!root) return false;
  const box = root.getBoundingClientRect();

  return box.left + panelWidth > document.documentElement.clientWidth - EDGE && box.right - panelWidth >= EDGE;
}
