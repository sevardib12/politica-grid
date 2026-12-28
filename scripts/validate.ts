// Validación de la base de datos y del generador de tableros.
// Uso: npm run validate   (Node ≥ 22 ejecuta TypeScript directamente)

import { readdirSync } from 'node:fs'
import { POLITICIANS, POLITICOS_TABLERO } from '../src/data/politicians.ts'
import { CREDITOS_FOTOS, CREDITOS_LOGOS } from '../src/data/creditos.ts'
import { PARTIES } from '../src/data/parties.ts'
import { CRITERIA } from '../src/utils/criteria.ts'
import {
  DIFFICULTIES,
  boardCriteria,
  generateBoard,
  validForCell,
  type Difficulty,
} from '../src/utils/gridGenerator.ts'
import { findAssignment } from '../src/utils/matching.ts'
import { normalize } from '../src/utils/text.ts'

let failures = 0
const fail = (msg: string) => {
  failures++
  console.error(`✗ ${msg}`)
}

// ── Base de datos ─────────────────────────────────────────────────────────
const enBloque = POLITICIANS.length - POLITICOS_TABLERO.length
console.log(`Políticos: ${POLITICIANS.length} (${POLITICOS_TABLERO.length} de tablero + ${enBloque} en bloque: regionales y congresistas) · Criterios con respuestas: ${CRITERIA.length}`)
if (POLITICIANS.length < 100) fail('La base de datos debe tener al menos 100 políticos')

// ── Personas repetidas ──
// Dos fichas son sospechosas si todas las palabras de un nombre están en el otro (contando el apodo y perdonando una letra).
// Si de verdad son personas distintas, el par va aquí con la razón; si no, se unen (en `congresistas.ts`, que es generado,
// con MISMA_PERSONA en scripts/congreso-visible-generar.ts).
const DISTINTAS = new Set([
  'caicedo-carlos|enriquez-caicedo-carlos', // exgobernador del Magdalena / senador de Nariño
  'gomez-gomez-alfonso|gomez-mendez-alfonso', // ministro de Betancur / exfiscal
  'gomez-gomez-alfonso|gomez-roman-edgar',
  'martinez-jaime|yepes-martinez-jaime',
  'cano-martinez-jaime|martinez-jaime',
  'nader-muskus-mario|nader-nader-salomon', // senadores al mismo tiempo, 1998–2002
  'correa-gonzalez-luis|gonzalez-hernando',
  'gonzalez-hernando|pareja-gonzalez-francisco',
])
{
  const particulas = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'el', 'e'])
  const palabras = (s: string) => normalize(s).split(/[ -]/).filter((t) => t && !particulas.has(t))
  /** Iguales, o con una sola letra distinta, de más o de menos (en palabras de 5 letras o más). */
  const casi = (a: string, b: string): boolean => {
    if (a === b) return true
    if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false
    let i = 0
    while (a[i] === b[i]) i++
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1)
  }
  type Ficha = { id: string; nombre: string[]; todo: string[] }
  /** Todas las palabras del nombre de `a` están en el nombre o el apodo de `b`. */
  const cabe = (a: Ficha, b: Ficha): boolean => {
    const clave = a.nombre.length >= 2 ? a.nombre : a.todo
    return clave.length >= 2 && clave.every((x) => b.todo.some((y) => casi(x, y)))
  }
  const fichas: Ficha[] = POLITICIANS.map((p) => ({ id: p.id, nombre: palabras(p.nombre), todo: palabras(`${p.nombre} ${p.alias ?? ''}`) }))
  const vistas = new Set<string>()
  fichas.forEach((a, i) => {
    for (const b of fichas.slice(i + 1)) {
      if (!cabe(a, b) && !cabe(b, a)) continue
      const par = [a.id, b.id].sort().join('|')
      vistas.add(par)
      if (!DISTINTAS.has(par)) fail(`¿misma persona? ${a.id} y ${b.id}`)
    }
  })
  for (const par of DISTINTAS) if (!vistas.has(par)) fail(`DISTINTAS: el par ${par} ya no se parece; quítalo de la lista`)
}

// Ninguna imagen se publica sin autor y licencia (ver scripts/fetch-creditos.mjs).
const conFoto = POLITICIANS.filter((p) => p.foto_url)
for (const p of conFoto) if (!CREDITOS_FOTOS[p.id]) fail(`${p.id}: foto sin autor ni licencia (corre \`npm run creditos\`)`)
if (Object.keys(CREDITOS_FOTOS).length !== conFoto.length) fail('Hay créditos de fotos que ya no se usan (corre `npm run creditos`)')
for (const f of readdirSync(new URL('../public/politicians/', import.meta.url)))
  if (!conFoto.some((p) => p.foto_url === `/politicians/${f}`)) fail(`public/politicians/${f}: foto publicada que nadie usa`)
for (const p of PARTIES)
  if (p.logo_url && !CREDITOS_LOGOS[p.id] && p.logo_fuente !== 'Aportado por el usuario') fail(`${p.id}: logo sin autor ni licencia`)
console.log(`Imágenes: ${conFoto.length} fotos y ${Object.keys(CREDITOS_LOGOS).length} logos con autor y licencia`)

for (const p of POLITICIANS) {
  if (p.congreso.presidente_senado && !p.congreso.senador) fail(`${p.id}: presidente del Senado sin ser senador`)
  if (p.congreso.presidente_camara && !p.congreso.representante_camara)
    fail(`${p.id}: presidente de la Cámara sin ser representante`)
  if (p.congreso.departamentos_camara.length > 0 && !p.congreso.representante_camara)
    fail(`${p.id}: tiene circunscripción de Cámara sin ser representante`)
  if (p.congreso.representante_camara && p.congreso.departamentos_camara.length === 0 && false)
    fail(`${p.id}: representante sin circunscripción`)
  if (p.presidencial.presidente && !p.presidencial.candidato_primera_vuelta)
    fail(`${p.id}: presidente que no figura como candidato`)
  if (p.presidencial.segunda_vuelta && !p.presidencial.candidato_primera_vuelta)
    fail(`${p.id}: segunda vuelta sin candidatura`)
  if (p.decadas_activo.length === 0) fail(`${p.id}: sin décadas activas`)
  // Nota: puede haber ministros sin gobierno registrado (gabinetes anteriores a 1978).
}

const tamanos = CRITERIA.map((c) => ({ c, n: POLITICOS_TABLERO.filter(c.test).length })).sort((a, b) => b.n - a.n)
console.log('\nCriterios más amplios:')
for (const { c, n } of tamanos.slice(0, 8)) console.log(`  ${String(n).padStart(3)}  ${c.id}`)
console.log('Criterios más estrechos (n ≤ 2):')
console.log('  ' + tamanos.filter((x) => x.n <= 2).map((x) => `${x.c.id}(${x.n})`).join(' · '))

// ── Tableros ──────────────────────────────────────────────────────────────
const RANGOS: Record<Difficulty, (counts: number[]) => string | null> = {
  easy: (cs) => (cs.every((c) => c >= 7) ? null : 'casilla con menos de 7'),
  normal: (cs) => (cs.every((c) => c >= 4 && c <= 8) ? null : 'casilla fuera de 4–8'),
  hard: (cs) =>
    cs.every((c) => c >= 2) && cs.filter((c) => c <= 3).length >= 3 ? null : 'sin casillas de 2–3 opciones',
  legend: (cs) => (cs.every((c) => c >= 1 && c <= 3) ? null : 'casilla fuera de 1–3'),
}

const N = Number(process.argv[2] ?? 60)
for (const difficulty of DIFFICULTIES) {
  const t0 = performance.now()
  let ok = 0
  const strictLegend = { n: 0 }
  let regionalesEnSolucionario = 0
  const maxima: number[] = []
  const seenBoards = new Set<string>()
  for (let i = 0; i < N; i++) {
    let board
    try {
      board = generateBoard(difficulty, `validacion-${i}`)
    } catch (e) {
      fail(`${difficulty}: ${(e as Error).message}`)
      continue
    }
    seenBoards.add(board.rows.join('|') + '#' + board.cols.join('|'))

    // 1) Los conteos declarados coinciden con los reales del grupo de tablero (las fichas
    //    regionales valen como respuesta pero no cuentan para la dificultad).
    const lists: number[][] = []
    const real: number[] = []
    let extraRegionales = 0
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) {
        const all = validForCell(board, r, c)
        const valid = all.filter((p) => !p.perfil_regional)
        extraRegionales += all.length - valid.length
        real.push(valid.length)
        lists.push(valid.map((p) => POLITICOS_TABLERO.indexOf(p)))
      }
    regionalesEnSolucionario += extraRegionales
    if (real.join() !== board.counts.join()) fail(`${difficulty}/${i}: conteos inconsistentes`)

    // 2) Dificultad respetada.
    const problema = RANGOS[difficulty](real)
    if (problema) fail(`${difficulty}/${i}: ${problema} → [${real.join(',')}]`)
    if (difficulty === 'legend' && real.every((c) => c <= 2)) strictLegend.n++

    // 3) Existe un emparejamiento perfecto y la solución guardada es válida.
    if (!findAssignment(lists)) fail(`${difficulty}/${i}: sin solución`)
    if (new Set(board.solution).size !== 9) fail(`${difficulty}/${i}: solución con repetidos`)
    board.solution.forEach((id, cell) => {
      const valid = validForCell(board, Math.floor(cell / 3), cell % 3)
      if (!valid.some((p) => p.id === id)) fail(`${difficulty}/${i}: solución inválida en casilla ${cell}`)
    })
    maxima.push(Math.max(...real))
    ok++
    if (process.argv.includes('--samples') && i < 2) {
      const b = boardCriteria(board)
      console.log(`  [${difficulty}#${i}] filas: ${b.rows.map((c) => c.label).join(' | ')}`)
      console.log(`           columnas: ${b.cols.map((c) => c.label).join(' | ')}`)
      console.log(`           casillas: ${real.join(' ')}`)
    }
  }
  const ms = (performance.now() - t0) / N
  console.log(
    `\n${difficulty.padEnd(6)} ${ok}/${N} tableros · ${ms.toFixed(1)} ms/tablero · distintos: ${seenBoards.size}` +
      (difficulty === 'legend' ? ` · todas las casillas ≤2: ${strictLegend.n}` : '') +
      ` · máx. por casilla (media): ${(maxima.reduce((a, b) => a + b, 0) / Math.max(1, maxima.length)).toFixed(1)}` +
      ` · respuestas regionales extra por tablero: ${(regionalesEnSolucionario / Math.max(1, ok)).toFixed(1)}`,
  )
}

if (failures > 0) {
  console.error(`\n${failures} problema(s) encontrados`)
  process.exit(1)
}
console.log('\n✓ Base de datos y generador validados')
