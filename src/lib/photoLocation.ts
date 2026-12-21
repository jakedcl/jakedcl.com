export type PhotoLocation = {lat: number; lng: number; label?: string}

export function photoLocationFrom(
  lat: unknown,
  lng: unknown,
  label?: unknown,
): PhotoLocation | undefined {
  if (
    typeof lat === 'number' && Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    typeof lng === 'number' && Number.isFinite(lng) && Math.abs(lng) <= 180
  ) {
    const trimmed =
      typeof label === 'string' ? label.trim() : ''
    return trimmed ? {lat, lng, label: trimmed} : {lat, lng}
  }
}
