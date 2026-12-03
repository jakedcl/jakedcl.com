import { ImageResponse } from 'next/og'

import { globeIconSvg, presetNameFor, type PresetName } from './engine'

/**
 * A PNG of the net globe at `size` px, made from src/lib/globe/config.json. Recolor the
 * globe there and every icon follows. Sizes up to 20px use the 'tiny' globe, up to 48px
 * the 'small' one, larger sizes the full net.
 */
export function globeIconResponse(
  size: number,
  options: { preset?: PresetName; fill?: number } = {},
) {
  const svg = globeIconSvg(size, options.preset ?? presetNameFor(size), {
    fill: options.fill,
  })
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} width={size} height={size} alt="" />,
    { width: size, height: size },
  )
}
