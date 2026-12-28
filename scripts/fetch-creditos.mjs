#!/usr/bin/env node
// Autor y licencia de cada foto y cada logo que viene de Wikimedia Commons: `npm run creditos`.
//
// Lee `src/data/photos.ts` y `src/data/partyLogos.ts`, consulta Commons por lotes y escribe
// `src/data/creditos.ts`, que muestran la sección «Fuentes y créditos» (#/creditos) y el solucionario.
// El archivo de cada foto queda guardado: si mañana el artículo cambia de imagen, el crédito sigue siendo el
// de la que tenemos. Una imagen sin licencia libre hace fallar el script (y `npm run validate`): no se publica.

import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const UA = 'PoliticaGridApp/1.0'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DESTINO = path.join(ROOT, 'src', 'data', 'creditos.ts')
const LOTE = 50

const LIBRE = /^(Public domain|CC0|CC BY(-SA)? \d\.\d|Attribution|Copyrighted free use)$/
const LICENCIA_ES = { 'Public domain': 'Dominio público', Attribution: 'Uso libre con atribución', 'Copyrighted free use': 'Uso libre' }

/** Autores que Commons da como plantilla, enlace o cadena de derivados: escritos a mano desde la página del archivo. */
const AUTOR = {
  'galan-sarmiento': 'ivanmarulanda (Flickr)',
  'garzon-angelino': 'CIAT; obra derivada de Angel paez y Coronades',
  'guerrero-rodrigo': 'Ministerio TIC Colombia; obra derivada de Sahaquiel9102',
  'lopez-michelsen': 'Fototeca online a comunismului românesc (IICCR)',
  'lozada-julian-gallo': 'Fernandagm1995',
  'maya-edgardo': 'FNDCol (YouTube)',
  'pastrana-arango': 'U.S. Department of Defense',
  'pastrana-borrero-misael': 'Fototeca online a comunismului românesc (IICCR)',
  'ramos-botero': 'nuestrociclismo.com; obra derivada de Oblongo',
  'restrepo-abondano-jose': 'Usuario 9364837@N06 (Flickr)',
  'zuluaga-oscar-ivan': 'PachoTvOficial (YouTube)',
  'char-chaljub-arturo': 'Hora724noticias (YouTube)',
  'torres-pablo-catatumbo': 'Boris Arenas',
  'fuerza-ciudadana': 'Autor desconocido',
  'ad-m19': 'Autor no indicado',
}

const limpio = (s) =>
  (s ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
const autorDe = (id, m) => {
  if (AUTOR[id]) return AUTOR[id]
  const autor = limpio(m.Attribution?.value || m.Artist?.value)
  // Fotogramas de YouTube: Commons da la dirección del canal; se muestra su nombre.
  const canal = autor.match(/^https?:\/\/www\.youtube\.com\/(?:(?:c|user|channel)\/)?@?([\w-]+)$/)
  return canal ? `${canal[1]} (YouTube)` : autor.replace(/^User:/, '').replace(/_/g, ' ')
}

async function consultar(host, params) {
  const url = `https://${host}/w/api.php?${new URLSearchParams({ ...params, format: 'json', formatversion: '2' })}`
  for (const espera of [1500, 30_000]) {
    await new Promise((r) => setTimeout(r, espera))
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return res.json()
    console.warn(`  ${host}: HTTP ${res.status}`)
  }
  throw new Error('Wikimedia está limitando las peticiones: vuelve a intentarlo más tarde')
}

const lotes = (xs) => Array.from({ length: Math.ceil(xs.length / LOTE) }, (_, i) => xs.slice(i * LOTE, (i + 1) * LOTE))
const cargar = async (nombre) => {
  try {
    return await import(`${pathToFileURL(path.join(ROOT, 'src', 'data', nombre)).href}?t=${Date.now()}`)
  } catch {
    return {}
  }
}

/** Archivo de Commons de cada foto: el que guardó la descarga, el del último crédito o la imagen del artículo. */
async function archivosDeFotos(fotos, previos) {
  const archivos = {}
  const faltan = {}
  for (const [id, f] of Object.entries(fotos)) {
    if (f.foto_archivo ?? previos[id]?.archivo) archivos[id] = f.foto_archivo ?? previos[id].archivo
    else {
      const { host, pathname } = new URL(f.foto_origen)
      ;(faltan[host] ??= {})[id] = decodeURIComponent(pathname.split('/wiki/')[1]).replace(/_/g, ' ')
    }
  }
  for (const [host, articulos] of Object.entries(faltan)) {
    for (const titulos of lotes([...new Set(Object.values(articulos))])) {
      const { query } = await consultar(host, { action: 'query', prop: 'pageimages', piprop: 'name', pilimit: '50', pilicense: 'any', redirects: '1', titles: titulos.join('|') })
      const alias = new Map([...(query.normalized ?? []), ...(query.redirects ?? [])].map((r) => [r.from, r.to]))
      const imagen = new Map(query.pages.map((p) => [p.title, p.pageimage]))
      for (const [id, titulo] of Object.entries(articulos)) {
        if (!titulos.includes(titulo)) continue
        let t = titulo
        while (alias.has(t)) t = alias.get(t)
        if (imagen.get(t)) archivos[id] = imagen.get(t).replace(/_/g, ' ')
      }
    }
  }
  return archivos
}

async function creditosDe(archivos) {
  const creditos = {}
  const problemas = []
  const porArchivo = new Map()
  for (const nombres of lotes([...new Set(Object.values(archivos))])) {
    const { query } = await consultar('commons.wikimedia.org', {
      action: 'query',
      prop: 'imageinfo',
      iiprop: 'extmetadata',
      iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl',
      titles: nombres.map((n) => `File:${n}`).join('|'),
    })
    for (const p of query.pages) porArchivo.set(p.title.replace(/^File:/, ''), p.imageinfo?.[0]?.extmetadata)
  }
  for (const [id, archivo] of Object.entries(archivos).sort()) {
    const m = porArchivo.get(archivo)
    const licencia = limpio(m?.LicenseShortName?.value)
    const autor = m ? autorDe(id, m) : ''
    if (!LIBRE.test(licencia) || !autor) {
      problemas.push(`${id}: ${archivo} → licencia «${licencia || 'sin dato'}», autor «${autor || 'sin dato'}»`)
      continue
    }
    const url = limpio(m.LicenseUrl?.value).replace(/^http:/, 'https:').replace(/\/deed\.\w+$/, '')
    creditos[id] = { autor, licencia: LICENCIA_ES[licencia] ?? licencia, ...(url ? { licencia_url: url } : {}), archivo }
  }
  return { creditos, problemas }
}

const { FOTOS } = await cargar('photos.ts')
const { PARTY_LOGOS } = await cargar('partyLogos.ts')
const { CREDITOS_FOTOS = {} } = await cargar('creditos.ts')

const fotos = await creditosDe(await archivosDeFotos(FOTOS, CREDITOS_FOTOS))
const logos = await creditosDe(
  Object.fromEntries(
    Object.entries(PARTY_LOGOS)
      .filter(([, l]) => l.logo_origen?.includes('/wiki/File:'))
      .map(([id, l]) => [id, decodeURIComponent(l.logo_origen.split('/wiki/File:')[1]).replace(/_/g, ' ')]),
  ),
)
const faltantes = Object.keys(FOTOS).filter((id) => !fotos.creditos[id])
const problemas = [...fotos.problemas, ...logos.problemas]
if (faltantes.length > 0 || problemas.length > 0) {
  console.error(`✗ Sin licencia libre comprobable:\n${[...new Set([...problemas, ...faltantes])].join('\n')}`)
  process.exit(1)
}

const filas = (c) => Object.entries(c).map(([id, x]) => `  ${JSON.stringify(id)}: ${JSON.stringify(x)},`).join('\n')
await writeFile(
  DESTINO,
  `// Generado por \`npm run creditos\` (scripts/fetch-creditos.mjs). No editar a mano.

/** Autor y licencia de una imagen, según su página en Wikimedia Commons. */
export interface Credito {
  autor: string
  licencia: string
  licencia_url?: string
  /** Nombre del archivo en Commons, sin el prefijo «File:». */
  archivo: string
}

/** Por id de político. */
export const CREDITOS_FOTOS: Record<string, Credito> = {
${filas(fotos.creditos)}
}

/** Por id de partido. */
export const CREDITOS_LOGOS: Record<string, Credito> = {
${filas(logos.creditos)}
}
`,
)
console.log(`✓ ${Object.keys(fotos.creditos).length} fotos y ${Object.keys(logos.creditos).length} logos con autor y licencia`)
