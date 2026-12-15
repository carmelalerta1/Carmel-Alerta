import { useState } from 'react'
import { t } from '../lib/i18n'
import { readTextSize, saveTextSize, TEXT_SIZES, type TextSize as Size } from '../lib/textSize'

export default function TextSize() {
  const [size, setSize] = useState<Size>(() => readTextSize())
  return (
    <div role="group" aria-label={t('Mida del text')} className="flex items-center gap-1">
      {TEXT_SIZES.map((s, n) => (
        <button key={s} type="button" aria-pressed={size === s} aria-label={[t('Normal'), t('Gran'), t('Molt gran')][n]}
          onClick={() => { setSize(s); saveTextSize(s) }}
          className={`flex h-10 w-10 items-center justify-center rounded-full font-bold ${size === s ? 'bg-secondary text-on-secondary' : 'bg-surface-container-high'}`}
          style={{ fontSize: `${14 + n * 3}px` }}>A</button>
      ))}
    </div>
  )
}
