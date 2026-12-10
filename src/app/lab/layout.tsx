import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function LabLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lab-route h-svh max-h-svh w-full max-w-[100vw] overflow-hidden bg-background text-ink">
      {children}
    </div>
  )
}