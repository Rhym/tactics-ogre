import { Fragment, type ReactNode } from 'react'

/** Renders the data files' light markup: `**bold**` and `_italic_`. */
export function RichText({ text }: { text: string }) {
  const out: ReactNode[] = []
  const re = /\*\*(.+?)\*\*|(?<![\w’'])_(.+?)_(?![\w])/g
  let last = 0
  let i = 0
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(<Fragment key={i++}>{text.slice(last, m.index)}</Fragment>)
    if (m[1] !== undefined) {
      out.push(
        <strong key={i++} className="font-semibold">
          {m[1]}
        </strong>,
      )
    } else {
      out.push(<em key={i++}>{m[2]}</em>)
    }
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(<Fragment key={i++}>{text.slice(last)}</Fragment>)
  return <>{out}</>
}
