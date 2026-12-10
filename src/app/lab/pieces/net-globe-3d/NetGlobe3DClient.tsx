'use client'

import dynamic from 'next/dynamic'

const NetGlobe3DViewer = dynamic(() => import('./NetGlobe3DViewer'), { ssr: false })

export default function NetGlobe3DClient() {
  return <NetGlobe3DViewer />
}