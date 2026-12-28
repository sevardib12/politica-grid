import { useEffect, useState } from 'react'
import type { Partido } from '../data/types.ts'
import { DURACION_GIRO_MS } from '../gabinete/engine.ts'

/** Lo que tarda la ruleta en este equipo: nada con «reducir movimiento», porque para sin animar. */
export function duracionGiro(): number {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURACION_GIRO_MS
}

/**
 * Cuándo se revela el partido. Cada vez que cambia `giro` (sale un partido nuevo, o se vuelve a sortear) la
 * ruleta gira y `girando` queda en true durante `duracionGiro()`; el partido no se muestra hasta que para.
 */
export function useGiro(partido: Partido | null, giro: number): { girando: boolean; mostrado: Partido | null } {
  const [visto, setVisto] = useState<{ giro: number; girando: boolean; mostrado: Partido | null }>({
    giro,
    girando: true,
    mostrado: null,
  })
  let actual = visto
  if (visto.giro !== giro) {
    // Un giro nuevo empieza al cambiar la clave, sin esperar a un efecto.
    actual = { giro, girando: true, mostrado: null }
    setVisto(actual)
  }
  const girando = actual.girando

  useEffect(() => {
    if (!girando) return
    const id = window.setTimeout(() => setVisto({ giro, girando: false, mostrado: partido }), duracionGiro())
    return () => window.clearTimeout(id)
  }, [giro, partido, girando])

  return actual
}
