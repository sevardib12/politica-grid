import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { duracionGiro } from '../components/giro.ts'
import { cryptoRng } from '../utils/cabinetRandomizer.ts'
import { ahoraMs } from '../utils/reloj.ts'
import { MS_CONTRARRELOJ, iniciarGabinete, reducirGabinete, restanteTurno, tiempoJugado, type AccionGabinete, type ConfigGabinete, type Contexto, type EstadoGabinete } from './engine.ts'
import type { Pool } from './pool.ts'

const FEEDBACK_MS = 2800

export interface UseGabinete {
  estado: EstadoGabinete
  /** Milisegundos jugados, sin contar los giros de la ruleta (congelado al terminar). */
  transcurridoMs: number
  /** Milisegundos que quedan del turno (15 s) o de la partida (contrarreloj); null si no hay cuenta atrás. */
  restanteMs: number | null
  seleccionar: (id: string | null) => void
  ubicar: (silla: number) => void
  resortear: () => void
  rendirse: () => void
}

/** Estado de una partida con su reloj, el feedback que se desvanece y el aviso único al terminar. */
export function useGabinete(config: ConfigGabinete, pool: Pool, onFinish?: (estado: EstadoGabinete) => void): UseGabinete {
  const ctx: Contexto = useMemo(() => ({ pool, rng: cryptoRng, giroMs: duracionGiro() }), [pool])
  const [estado, dispatch] = useReducer(
    (s: EstadoGabinete, a: AccionGabinete) => reducirGabinete(s, a, ctx),
    undefined,
    () => iniciarGabinete(config, ctx, ahoraMs()),
  )
  const [ahora, setAhora] = useState(ahoraMs)
  const terminadaRef = useRef(false)
  const onFinishRef = useRef(onFinish)
  useEffect(() => {
    onFinishRef.current = onFinish
  }, [onFinish])

  const jugando = estado.estado === 'jugando'

  // Reloj: corre solo durante la partida.
  useEffect(() => {
    if (!jugando) return
    const id = window.setInterval(() => {
      const now = ahoraMs()
      setAhora(now)
      dispatch({ type: 'TICK', now })
    }, 250)
    return () => window.clearInterval(id)
  }, [jugando])

  // Los mensajes se desvanecen solos.
  useEffect(() => {
    if (!estado.retro) return
    const id = window.setTimeout(() => dispatch({ type: 'LIMPIAR_RETRO' }), FEEDBACK_MS)
    return () => window.clearTimeout(id)
  }, [estado.retro])

  // Aviso único al terminar (estadísticas).
  useEffect(() => {
    if (!jugando && !terminadaRef.current) {
      terminadaRef.current = true
      onFinishRef.current?.(estado)
    }
  }, [jugando, estado])

  const transcurridoMs = tiempoJugado(estado, ahora)
  let restanteMs: number | null = null
  if (estado.config.temporizador === 'contrarreloj') restanteMs = Math.max(0, MS_CONTRARRELOJ - transcurridoMs)
  if (estado.config.temporizador === 'turno') restanteMs = restanteTurno(estado, ahora)

  const seleccionar = useCallback((id: string | null) => dispatch({ type: 'SELECCIONAR', id, now: ahoraMs() }), [])
  const ubicar = useCallback((silla: number) => dispatch({ type: 'UBICAR', silla, now: ahoraMs() }), [])
  const resortear = useCallback(() => dispatch({ type: 'RESORTEAR', now: ahoraMs() }), [])
  const rendirse = useCallback(() => dispatch({ type: 'RENDIRSE', now: ahoraMs() }), [])

  return { estado, transcurridoMs, restanteMs, seleccionar, ubicar, resortear, rendirse }
}
