// Reloj de las partidas. `Date.now()` depende de la hora del equipo: si alguien la atrasa a mitad de un turno, la
// cuenta atrás se alarga. `performance.now()` no se puede mover, pero en algunos equipos se detiene mientras
// duermen. Este reloj avanza con `performance.now()` y solo usa la fecha cuando muestra que pasó bastante más
// tiempo (el equipo durmió). Así nunca retrocede y dormir el equipo no pausa la partida.

/** Diferencia a partir de la cual se cree a la fecha: por debajo es redondeo o ajuste de la hora por red. */
const SALTO_MS = 1000

/** Crea un reloj a partir de dos fuentes en milisegundos. Se separa para poder probarlo con fuentes simuladas. */
export function crearReloj(monotono: () => number, fecha: () => number): () => number {
  let ultimoMonotono = monotono()
  let ultimaFecha = fecha()
  let total = ultimaFecha
  return () => {
    const m = monotono()
    const f = fecha()
    const porMonotono = Math.max(0, m - ultimoMonotono)
    const porFecha = f - ultimaFecha
    total += porFecha - porMonotono > SALTO_MS ? porFecha : porMonotono
    ultimoMonotono = m
    ultimaFecha = f
    return Math.round(total)
  }
}

/** Instante actual en milisegundos, para medir duraciones de una partida (no para saber qué día es). */
export const ahoraMs = crearReloj(
  () => performance.now(),
  () => Date.now(),
)
