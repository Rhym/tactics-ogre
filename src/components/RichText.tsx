import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'

/**
 * Renders the data files' light markup: `**bold**`, `_italic_` and `[label](/path)` for a link
 * to another page of the app.
 */
export function RichText({ text }: { text: string }) {
  const out: ReactNode[] = []
  const re = /\*\*(.+?)\*\*|(?<![\w’'])_(.+?)_(?![\w])|\[([^\]]+)\]\((\/[^)\s]*)\)/g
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
    } else if (m[2] !== undefined) {
      out.push(<em key={i++}>{m[2]}</em>)
    } else {
      // `hover:text-current!`: accordion content recolours its links on hover, for pale stone.
      out.push(
        <Link
          key={i++}
          to={m[4]}
          className="font-semibold underline underline-offset-3 hover:text-current! hover:decoration-2"
        >
          {m[3]}
        </Link>,
      )
    }
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(<Fragment key={i++}>{text.slice(last)}</Fragment>)
  return <>{out}</>
}
