import type {HowItWorksStep, SignalAccent} from '@/lib/content'

import StackIcon from './StackIcon'

const accentVar: Record<SignalAccent, string> = {
  yellow: 'var(--signal-yellow)',
  blue: 'var(--signal-blue)',
  red: 'var(--signal-red)',
  green: 'var(--signal-green)',
}

export default function FlowDiagram({
  steps,
  size = 'sm',
}: {
  steps: HowItWorksStep[]
  size?: 'sm' | 'md'
}) {
  if (steps.length === 0) return null
  const compact = size === 'sm'
  return (
    <div className={`flow-diagram flow-diagram--${size}`} role="list">
      {steps.map((step, index) => (
        <div key={step._key ?? step.title} className="flow-diagram__segment" role="listitem">
          <div
            className={`flow-diagram__box${compact ? ' flow-diagram__box--sm' : ''}`}
            style={{['--flow-accent' as string]: accentVar[step.accent]}}
          >
            <div className="flow-diagram__title">
              {step.iconSlug ? (
                <StackIcon slug={step.iconSlug} name={step.title} size={compact ? 18 : 20} />
              ) : null}
              <span>{step.title}</span>
            </div>
            {step.body ? <p>{step.body}</p> : null}
          </div>
          {index < steps.length - 1 ? <div className="flow-diagram__arrow" aria-hidden /> : null}
        </div>
      ))}
    </div>
  )
}