import { FILM_GRAIN, filmGrainTileDataUri } from '@/lib/filmGrain'

export default function FilmGrainOverlay() {
  const tile = filmGrainTileDataUri()
  const size = FILM_GRAIN.tileSize

  return (
    <div
      className="portfolio-film-grain"
      aria-hidden
      style={{
        backgroundImage: `url("${tile}")`,
        backgroundSize: `${size}px ${size}px`,
      }}
    />
  )
}