import type {ProjectTrait, WorkFilterLabels} from '@/lib/content'
import {traitLabelFor} from '@/lib/workFilters'

export default function ProjectTraitPills({
  trait,
  isClientWork,
  traitNote,
  labels,
  className = '',
}: {
  trait: ProjectTrait | null
  isClientWork: boolean
  traitNote: string
  labels: WorkFilterLabels
  className?: string
}) {
  const hasTrait = trait !== null && traitLabelFor(trait, labels)
  const hasClient = isClientWork && labels.traitClientBadgeLabel
  const note = traitNote.trim()
  if (!hasTrait && !hasClient && !note) return null

  return (
    <span className={`work-trait-pills${className ? ` ${className}` : ''}`}>
      {hasTrait ? <span className="work-trait-pills__pill work-trait-pills__pill--trait">{traitLabelFor(trait, labels)}</span> : null}
      {note ? <span className="work-trait-pills__pill work-trait-pills__pill--note">{note}</span> : null}
      {hasClient ? <span className="work-trait-pills__pill work-trait-pills__pill--client">{labels.traitClientBadgeLabel}</span> : null}
    </span>
  )
}