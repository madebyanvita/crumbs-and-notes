import { Link } from 'react-router-dom'
import { ChefHat, ShoppingBasket } from 'lucide-react'
import { PageHeading } from '../components/PageHeading'

const FEATURES = {
  companion: {
    icon: ChefHat,
    annotation: 'a helping hand in the kitchen',
    title: 'Kitchen Companion',
    intro: 'A cooking companion that works with the recipes in your diary.',
    points: [
      'Plan a dinner from recipes you’ve actually saved',
      'Scale them to the number of guests',
      'Compare them with what’s already in your pantry',
      'Build a shopping list that you review and approve before anything is saved',
    ],
  },
  'shopping-list': {
    icon: ShoppingBasket,
    annotation: 'for the next trip to the shops',
    title: 'Shopping List',
    intro: 'A list built from your recipes, grouped the way you shop.',
    points: [
      'Add ingredients from any recipe',
      'Combine matching items without mixing incompatible units',
      'Group by Produce, Dairy, Pantry and more',
      'Tick items off as you shop, all saved in this browser',
    ],
  },
} as const

export function ComingSoon({ feature }: { feature: keyof typeof FEATURES }) {
  const f = FEATURES[feature]
  return (
    <div>
      <PageHeading annotation={f.annotation} title={f.title}>
        {f.intro}
      </PageHeading>
      <div className="paper-sheet relative max-w-2xl p-6 md:p-8">
        <span className="tape -top-3 left-10 -rotate-3" aria-hidden />
        <div className="flex items-center gap-3">
          <f.icon size={28} className="text-sage-dark" aria-hidden />
          <p className="rounded-full bg-kraft px-3 py-1 text-xs font-semibold tracking-wide uppercase">Not built yet · Coming in Phase 3</p>
        </div>
        <p className="mt-5 font-hand text-2xl">What it will do:</p>
        <ul className="mt-2 space-y-2">
          {f.points.map((point) => (
            <li key={point} className="flex gap-3 leading-relaxed">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta" aria-hidden />
              {point}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink-soft">This page is a placeholder so you can see where the feature will live. Nothing here is simulated.</p>
        <Link to="/diary" className="btn-primary mt-6">
          Back to my diary
        </Link>
      </div>
    </div>
  )
}
