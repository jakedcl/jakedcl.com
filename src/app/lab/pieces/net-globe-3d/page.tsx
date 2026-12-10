import Link from 'next/link'

import NetGlobe3DClient from './NetGlobe3DClient'

export const metadata = {
  title: 'Net Globe 3D',
  robots: { index: false, follow: false },
}

export default function NetGlobe3DPage() {
  return (
    <div className="fixed inset-0 h-svh max-h-svh w-full max-w-[100vw] overflow-hidden">
      <Link
        href="/lab"
        className="lab-back-link fixed left-3 top-3 z-30 border-[1.5px] border-ink bg-[#fffcf7] px-2.5 py-1.5 font-mono text-xs uppercase tracking-widest text-ink no-underline hover:bg-[#f5c518]"
      >
        ← Lab
      </Link>
      <main className="flex h-full w-full items-center justify-center overflow-hidden">
        <NetGlobe3DClient />
      </main>
    </div>
  )
}