import type { Route } from '@/data'
import { alignmentNames, RouteEmblem } from './RouteEmblem'

export function RouteBadge({ route }: { route?: Route }) {
  if (!route || route === 'any') return null
  return (
    <span className="route-pill">
      <RouteEmblem route={route} className="-my-1 -ml-1 size-4" />
      {alignmentNames[route]} route only
    </span>
  )
}
