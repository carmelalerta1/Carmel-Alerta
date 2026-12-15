/** Mida del text, desada al dispositiu. Escala tota la interfície (la tipografia és en rem). */
const KEY = 'carmel-alerta:text-size'
export const TEXT_SIZES = [100, 115, 130] as const
export type TextSize = (typeof TEXT_SIZES)[number]

export function readTextSize(): TextSize {
  try {
    const v = Number(localStorage.getItem(KEY))
    return (TEXT_SIZES as readonly number[]).includes(v) ? (v as TextSize) : 100
  } catch { return 100 }
}

export function applyTextSize(s: TextSize = readTextSize()) {
  document.documentElement.style.fontSize = `${s}%`
}

export function saveTextSize(s: TextSize) {
  try { localStorage.setItem(KEY, String(s)) } catch { /* sense espai */ }
  applyTextSize(s)
}
