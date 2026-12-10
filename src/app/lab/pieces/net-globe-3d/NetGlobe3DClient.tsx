'use client'

import dynamic from 'next/dynamic'

const NetGlobe3DViewer = dynamic(() => import('./NetGlobe3DViewer'), { ssr: false })

export default function NetGlobe3DClient() {
  return (
    <div className="h-full min-h-0 w-full min-w-0 max-h-full max-w-full">
      <NetGlobe3DViewer />
    </div>
  )
}