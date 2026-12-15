import { Link } from 'react-router-dom'
import { ChefHat } from 'lucide-react'
import { PageHeading } from '../components/PageHeading'
import { Botanical } from '../components/art/Botanical'

const FEATURES = {
  companion: {
    icon: ChefHat,
    annotation: 'a helping hand in the kitchen',
    title: 'Kitchen Companion',
    intro: 'A cooking companion that works with the recipes in your diary.',
    points: [
      'Find recipes in your own diary (“something quick with spinach”)',
      'Suggest what to cook from the ingredients you have',
      'Scale recipes and suggest substitutions, clearly marked as suggestions',
      'Plan meals and compare them with your pantry',
      'Turn a plan into one combined shopping list that you review first',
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
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,42rem)_1fr]">
        <div className="page relative rounded-[3px] px-6 pt-8 pb-9 md:px-10">
          <span className="hinge -top-1.5 left-10 -rotate-3" aria-hidden />
          <div className="flex flex-wrap items-center gap-3">
            <f.icon size={26} strokeWidth={1.5} className="text-moss" aria-hidden />
            <p className="rounded-full border border-dashed border-ink/35 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-ink-soft uppercase">
              Not built yet · Coming in Phase 3
            </p>
          </div>
          <p className="display mt-7 text-3xl">What it will do</p>
          <ul className="mt-4 space-y-3">
            {f.points.map((point, i) => (
              <li key={point} className="flex gap-4 leading-relaxed">
                <span className="w-5 shrink-0 font-serif text-xl leading-6 text-rose-deep italic" aria-hidden>
                  {i + 1}
                </span>
                {point}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-ink-soft">This page is a placeholder so you can see where the feature will live. Nothing here is simulated.</p>
          <Link to="/diary" className="btn-primary mt-6">
            Back to my diary
          </Link>
        </div>
        <Botanical name={feature === 'companion' ? 'rosemary' : 'lemon'} className="mx-auto hidden h-72 w-auto rotate-12 opacity-90 lg:block" />
      </div>
    </div>
  )
}
