import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'

export function NotFound() {
  return (
    <EmptyState
      title="This page fell out of the diary"
      emblem="petals"
      action={
        <Link to="/" className="btn-primary">
          Back to the cover
        </Link>
      }
    >
      We couldn’t find what you were looking for.
    </EmptyState>
  )
}
