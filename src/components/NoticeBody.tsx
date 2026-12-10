import type { ReactNode } from 'react'

/**
 * Pinta el text d'un avís. Format (el que escriuen els moderadors):
 *   ## Títol d'un bloc (per exemple un dia)
 *   hora | activitat | lloc        (el lloc és opcional)
 * Qualsevol altra línia es mostra com a paràgraf.
 */
export default function NoticeBody({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let rows: string[][] = []

  const flush = () => {
    if (!rows.length) return
    const k = blocks.length
    blocks.push(
      <ul key={`r${k}`} className="divide-y divide-outline-variant/40 overflow-hidden rounded-lg border border-outline-variant/50">
        {rows.map((r, i) => (
          <li key={i} className="flex gap-3 p-2.5">
            <span className="w-24 shrink-0 font-label-md text-label-md text-primary">{r[0]}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-body-md text-body-md text-on-surface">{r[1]}</span>
              {r[2] && <span className="block font-caption text-caption text-on-surface-variant">{r[2]}</span>}
            </span>
          </li>
        ))}
      </ul>,
    )
    rows = []
  }

  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) { flush(); continue }
    if (line.startsWith('## ')) {
      flush()
      blocks.push(<h4 key={`h${blocks.length}`} className="mt-1 font-headline-sm text-headline-sm text-secondary">{line.slice(3)}</h4>)
    } else if (line.includes(' | ')) {
      rows.push(line.split(' | ').map((x) => x.trim()))
    } else {
      flush()
      blocks.push(<p key={`p${blocks.length}`} className="text-body-md text-on-surface-variant">{line}</p>)
    }
  }
  flush()

  return <div className="mt-2 flex flex-col gap-2">{blocks}</div>
}
