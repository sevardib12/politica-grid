// Comprueba los relojes de los tres juegos: `npm run validate:reloj`.
// Una jugada tardía no cuenta, la ruleta no consume tiempo y mover la hora del equipo no alarga un turno.
import { DURACION_GIRO_MS, MS_CONTRARRELOJ, SEGUNDOS_TURNO, disponiblesDelPartido, iniciarGabinete, reducirGabinete, restanteTurno, tiempoJugado, type Contexto, type EstadoGabinete, type Temporizador } from '../src/gabinete/engine.ts'
import { poolCompleto } from '../src/gabinete/pool.ts'
import { TOP10_LISTS } from '../src/data/top10Lists.ts'
import { initGame, reducer as reducirGrid } from '../src/game/engine.ts'
import { initTop10, reducer as reducirTop10, TIMED_SECONDS } from '../src/top10/engine.ts'
import { mulberry32 } from '../src/utils/cabinetRandomizer.ts'
import { crearReloj } from '../src/utils/reloj.ts'

let fallos = 0
function comprobar(texto: string, ok: boolean, detalle?: unknown): void {
  if (!ok) fallos++
  console[ok ? 'log' : 'error'](`${ok ? '✓' : '✗'} ${texto}${detalle !== undefined && !ok ? ` (${String(detalle)})` : ''}`)
}

const G = DURACION_GIRO_MS
const TURNO = SEGUNDOS_TURNO * 1000
const T0 = 1_000_000
const ctxCon = (giroMs: number): Contexto => ({ pool: poolCompleto(), rng: mulberry32(11), giroMs })
const cfg = (temporizador: Temporizador) => ({ daily: false, dateKey: null, temporizador, dificultad: 'normal' as const })

/** Elige a un miembro del partido sorteado y lo ubica en la primera silla libre. */
function nombrar(e: EstadoGabinete, ctx: Contexto, now: number): EstadoGabinete {
  const conCandidato = reducirGabinete(e, { type: 'SELECCIONAR', id: disponiblesDelPartido(e, ctx)[0], now }, ctx)
  return reducirGabinete(conCandidato, { type: 'UBICAR', silla: conCandidato.sillas.indexOf(null), now }, ctx)
}

// ── Gabinete: turno de 15 s ──
{
  const ctx = ctxCon(G)
  const e = iniciarGabinete(cfg('turno'), ctx, T0)
  comprobar('Mientras gira la ruleta quedan los 15 s completos', restanteTurno(e, T0) === TURNO && restanteTurno(e, T0 + G) === TURNO)
  comprobar('El turno empieza a contar cuando la ruleta para', restanteTurno(e, T0 + G + 1000) === TURNO - 1000)
  comprobar('A los 15 s de jugar (17 con la ruleta) vence, no antes', reducirGabinete(e, { type: 'TICK', now: T0 + G + TURNO - 1 }, ctx).errores === 0 && reducirGabinete(e, { type: 'TICK', now: T0 + G + TURNO }, ctx).errores === 1)

  const dos = nombrar(e, ctx, T0 + G + 5000)
  comprobar('Cada partido nuevo vuelve a dar 15 s después de girar', dos.sillas[0] !== null && restanteTurno(dos, T0 + G + 5000 + G) === TURNO)
  const re = reducirGabinete(dos, { type: 'RESORTEAR', now: T0 + 2 * G + 6000 }, ctx)
  comprobar('Re-sortear también espera a la ruleta', restanteTurno(re, T0 + 3 * G + 6000) === TURNO)

  const elegido = reducirGabinete(e, { type: 'SELECCIONAR', id: disponiblesDelPartido(e, ctx)[0], now: T0 + G + 1 }, ctx)
  const tarde = reducirGabinete(elegido, { type: 'UBICAR', silla: 0, now: T0 + G + TURNO }, ctx)
  comprobar('Ubicar con el turno vencido no cuenta y cobra el error', tarde.sillas[0] === null && tarde.errores === 1 && tarde.candidato === null)

  const congelada = reducirGabinete(e, { type: 'TICK', now: T0 + 600_000 }, ctx)
  comprobar('Diez minutos con la página congelada cobran todos los turnos', congelada.estado === 'perdida' && congelada.errores === 3, congelada.errores)
  comprobar('…y la partida termina cuando venció el tercero, no al volver', congelada.fin === T0 + 3 * (G + TURNO), congelada.fin)
  const unTurno = reducirGabinete(e, { type: 'TICK', now: T0 + G + TURNO + G + 3000 }, ctx)
  comprobar('Al volver a mitad del segundo turno queda lo que faltaba de él', unTurno.errores === 1 && restanteTurno(unTurno, T0 + G + TURNO + G + 3000) === TURNO - 3000)
  const sinAnimar = iniciarGabinete(cfg('turno'), ctxCon(0), T0)
  comprobar('Sin animación, el turno empieza de una vez', restanteTurno(sinAnimar, T0 + 1000) === TURNO - 1000)
}

// ── Gabinete: contrarreloj y tiempo final ──
{
  const ctx = ctxCon(G)
  let e = iniciarGabinete(cfg('contrarreloj'), ctx, T0)
  let t = T0
  for (let i = 0; i < 10; i++) {
    t += G + 1000
    e = nombrar(e, ctx, t)
  }
  comprobar('Diez jugadas de 1 s suman 10 s jugados: los giros no cuentan', tiempoJugado(e, t) === 10_000 && tiempoJugado(e, t + G) === 10_000, tiempoJugado(e, t))
  const limite = e.inicio + MS_CONTRARRELOJ
  comprobar('El contrarreloj vence a los 5 min jugados', reducirGabinete(e, { type: 'TICK', now: limite - 1 }, ctx).estado === 'jugando' && reducirGabinete(e, { type: 'TICK', now: limite }, ctx).estado === 'perdida')
  const tarde = nombrar(e, ctx, limite + 60_000)
  comprobar('En contrarreloj, una jugada tardía no cuenta', tarde.estado === 'perdida' && tarde.fin === limite && tarde.sillas.filter(Boolean).length === 10)
  const rendida = reducirGabinete(e, { type: 'RENDIRSE', now: t + 500 }, ctx)
  comprobar('Rendirse mientras gira no resta tiempo jugado', tiempoJugado(rendida, t + 500) === 10_000)
  const reGiro = reducirGabinete(e, { type: 'RESORTEAR', now: t + 500 }, ctx)
  comprobar('Volver a sortear a mitad de un giro tampoco altera lo jugado', tiempoJugado(reGiro, t + 500) === 10_000 && tiempoJugado(reGiro, t + 500 + G + 1000) === 11_000)
}

// ── Política Grid ──
{
  const inicio = initGame({ mode: 'libre', timer: 40, difficulty: 'easy', seed: 'reloj', daily: false }, T0)
  const abierta = reducirGrid(inicio, { type: 'SELECT_CELL', cell: 0, now: T0 + 1 })
  const id = inicio.board.solution[0]
  comprobar('Grid: a tiempo, la respuesta cuenta', reducirGrid(abierta, { type: 'GUESS', politicianId: id, now: T0 + 39_999 }).cells[0] === id)
  const tarde = reducirGrid(abierta, { type: 'GUESS', politicianId: id, now: T0 + 200_000 })
  comprobar('Grid: con el turno vencido no cuenta y termina a la hora límite', tarde.cells[0] === null && tarde.endReason === 'tiempo' && tarde.endedAt === T0 + 40_000)
  const libre = initGame({ mode: 'libre', timer: 0, difficulty: 'easy', seed: 'reloj', daily: false }, T0)
  const sinReloj = reducirGrid(reducirGrid(libre, { type: 'SELECT_CELL', cell: 0, now: T0 }), { type: 'GUESS', politicianId: libre.board.solution[0], now: T0 + 9_000_000 })
  comprobar('Grid: sin tiempo, nunca vence', sinReloj.cells[0] !== null)
}

// ── Política Top 10 ──
{
  const lista = TOP10_LISTS[0]
  const base = { challengeId: lista.id, daily: false, dateKey: null }
  const inicio = initTop10({ ...base, mode: 'contrarreloj' }, T0)
  const fin = T0 + TIMED_SECONDS * 1000
  comprobar('Top 10: a tiempo, la respuesta cuenta', reducirTop10(inicio, { type: 'GUESS', text: lista.items[0].nombre, now: fin - 1 }).found[0])
  const tarde = reducirTop10(inicio, { type: 'GUESS', text: lista.items[0].nombre, now: fin + 180_000 })
  comprobar('Top 10: con el tiempo vencido no cuenta y termina a la hora límite', !tarde.found[0] && tarde.status === 'timeout' && tarde.endedAt === fin)
  comprobar('Top 10: en modo Normal, nunca vence', reducirTop10(initTop10({ ...base, mode: 'normal' }, T0), { type: 'GUESS', text: lista.items[0].nombre, now: T0 + 9_000_000 }).found[0])
}

// ── Reloj del equipo ──
{
  let mono = 0
  let fecha = 5_000_000
  const reloj = crearReloj(() => mono, () => fecha)
  const pasar = (m: number, f: number) => {
    mono += m
    fecha += f
    return reloj()
  }
  const t0 = reloj()
  comprobar('El reloj avanza con el tiempo real', pasar(250, 250) - t0 === 250)
  comprobar('Atrasar la hora una hora no lo devuelve ni lo frena', pasar(1000, 1000 - 3_600_000) - t0 === 1250)
  comprobar('Si el equipo durmió 10 min, esos 10 min cuentan', pasar(5, 600_000) - t0 === 601_250)
  let redondeo = 0
  for (let i = 0; i < 4000; i++) redondeo = pasar(250, i % 2 ? 251 : 249) - t0
  comprobar('El redondeo de la hora no lo adelanta', redondeo === 601_250 + 1_000_000, redondeo)
}

console.log(fallos === 0 ? '\n✓ Relojes validados' : `\n✗ ${fallos} comprobación(es) fallaron`)
if (fallos > 0) process.exit(1)
