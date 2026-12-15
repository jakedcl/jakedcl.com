import type {AboutResumeRole, Certification} from '@/lib/content'
import {contentLinkClass} from '@/lib/contentLink'

import NewTabNote from './NewTabNote'

function RoleRow({role}: {role: AboutResumeRole}) {
  return (
    <div className="resume-rows__row">
      <b className="resume-rows__title">{role.title}</b>
      <span className="resume-rows__org">
        {role.organizationUrl ? (
          <a href={role.organizationUrl} className={contentLinkClass}>
            {role.organization}
          </a>
        ) : (
          role.organization
        )}
      </span>
      {role.period ? <span className="resume-rows__dates">{role.period}</span> : null}
    </div>
  )
}

export function ExperienceRows({roles}: {roles: AboutResumeRole[]}) {
  if (roles.length === 0) return null
  return (
    <div className="resume-rows">
      {roles.map((role) => (
        <RoleRow key={role._key ?? `${role.title}-${role.organization}`} role={role} />
      ))}
    </div>
  )
}

export function EducationCertRows({
  education,
  certifications,
  newTabNote,
}: {
  education: AboutResumeRole[]
  certifications: Certification[]
  newTabNote: string
}) {
  if (education.length === 0 && certifications.length === 0) return null
  return (
    <div className="resume-rows resume-rows--edu">
      {education.map((entry) => (
        <RoleRow key={entry._key ?? entry.title} role={entry} />
      ))}
      {certifications.map((cert) => (
        <div key={cert._key ?? cert.name} className="resume-rows__row resume-rows__row--edu">
          <b className="resume-rows__title">{cert.name}</b>
          <span className="resume-rows__org">{cert.issuer}</span>
          {cert.url && cert.linkText ? (
            <a
              href={cert.url}
              className={`resume-rows__dates ${contentLinkClass}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {cert.date ? `${cert.date} · ` : ''}
              {cert.linkText}
              <NewTabNote note={newTabNote} />
            </a>
          ) : cert.date ? (
            <span className="resume-rows__dates">{cert.date}</span>
          ) : null}
        </div>
      ))}
    </div>
  )
}