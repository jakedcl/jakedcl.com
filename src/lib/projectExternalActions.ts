import type { ProjectPageAction } from '@/app/components/ProjectPageActions'

export function projectExternalActions(
  project: { link: string; githubUrl: string },
  labels: { visitSiteLabel: string; sourceLabel: string },
): { visit: ProjectPageAction | null; github: ProjectPageAction | null } {
  const visit =
    project.link && labels.visitSiteLabel
      ? { href: project.link, label: labels.visitSiteLabel }
      : null
  const github =
    project.githubUrl && labels.sourceLabel
      ? { href: project.githubUrl, label: labels.sourceLabel }
      : null
  return { visit, github }
}