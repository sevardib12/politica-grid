import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { CREDITOS_FOTOS, CREDITOS_LOGOS, type Credito } from '../data/creditos.ts'
import { PARTY_BY_ID } from '../data/parties.ts'
import { POLITICIANS_BY_ID } from '../data/politicians.ts'
import { commonsUrl, reportarUrl } from '../utils/enlaces.ts'
import { ReportLink } from './Enlaces.tsx'

const CLASE_ENLACE = 'font-semibold text-cyan underline-offset-2 hover:underline'

function Externo({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className={CLASE_ENLACE}>
      {children}
    </a>
  )
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-6">
      <h2 className="font-display mb-3 text-[1.6rem] tracking-[0.03em] text-slate-50 sm:text-[1.9rem]">{titulo}</h2>
      <div className="max-w-[44rem] space-y-3 text-[15px] leading-relaxed text-slate-300">{children}</div>
    </section>
  )
}

/** Lista plegable de imágenes: qué es, quién la hizo, con qué licencia y dónde está el original. */
function ListaCreditos({ resumen, filas }: { resumen: string; filas: { id: string; nombre: string; credito: Credito }[] }) {
  return (
    <details className="rounded-xl border border-line bg-panel">
      <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-bold text-slate-50">{resumen}</summary>
      <ul className="divide-y divide-line/60 border-t border-line px-4 text-[13px] leading-snug">
        {filas.map(({ id, nombre, credito }) => (
          <li key={id} className="break-words py-2.5">
            <Externo href={commonsUrl(credito.archivo)}>{nombre}</Externo>
            <span className="block text-slate-300">
              {credito.autor} · {credito.licencia_url ? <Externo href={credito.licencia_url}>{credito.licencia}</Externo> : credito.licencia}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}

const porNombre = (a: { nombre: string }, b: { nombre: string }) => a.nombre.localeCompare(b.nombre, 'es')
const FOTOS = Object.entries(CREDITOS_FOTOS)
  .map(([id, credito]) => ({ id, credito, nombre: POLITICIANS_BY_ID.get(id)?.nombre ?? id }))
  .sort(porNombre)
const LOGOS = Object.entries(CREDITOS_LOGOS)
  .map(([id, credito]) => ({ id, credito, nombre: PARTY_BY_ID.get(id)?.nombre ?? id }))
  .sort(porNombre)

/** Página #/creditos: aviso no oficial, de dónde salen los datos y las imágenes, y qué se guarda del jugador. */
export function CreditosScreen() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-10 pt-4 sm:px-6 sm:pt-7">
      <a href="#/" className="btn-secondary mb-6">
        <ArrowLeft size={16} aria-hidden="true" /> Menú principal
      </a>
      <h1 className="font-display text-balance text-[2.6rem] text-slate-50 sm:text-[3.5rem]">
        Fuentes, créditos y <span className="text-gold">aviso no oficial</span>
      </h1>

      <div className="mt-7 space-y-8">
        <Seccion titulo="Urna no es oficial">
          <p>
            Urna es un juego independiente. No pertenece a ningún partido, candidato, político ni entidad del Estado, y ninguno lo respalda.
            Que alguien aparezca en el juego no significa que lo apruebe, ni que el juego lo apoye.
          </p>
          <p>Los nombres y logos de los partidos son de sus titulares. Se usan solo para identificarlos.</p>
        </Seccion>

        <Seccion titulo="De dónde salen los datos">
          <p>
            Los cargos, periodos y partidos vienen de <Externo href="https://es.wikipedia.org">Wikipedia en español</Externo> (textos con licencia{' '}
            <Externo href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</Externo>), de{' '}
            <Externo href="https://congresovisible.uniandes.edu.co">Congreso Visible</Externo>, de la Universidad de los Andes, y del{' '}
            <Externo href="https://www.senado.gov.co">Senado de la República</Externo>. Cada lista de Política Top 10 muestra su fuente al terminar.
          </p>
          <p>Puede haber errores. Si un dato no cuadra, repórtalo con la fuente que lo confirma.</p>
          <ReportLink href={reportarUrl('dato del juego', 'Persona o casilla:')} />
        </Seccion>

        <Seccion titulo="Fotos y logos">
          <p>
            Todas las fotos son de <Externo href="https://commons.wikimedia.org">Wikimedia Commons</Externo> y tienen licencia libre. Se redujeron de
            tamaño y el juego las muestra recortadas. Quien no tiene una foto libre aparece con sus iniciales.
          </p>
          <ListaCreditos resumen={`${FOTOS.length} fotos: autor y licencia`} filas={FOTOS} />
          <ListaCreditos resumen={`${LOGOS.length} logos: autor y licencia`} filas={LOGOS} />
          <p>¿Una imagen es tuya y no debería estar aquí? Avisa y se retira.</p>
          <ReportLink href={reportarUrl('imagen', 'Imagen que se debe corregir o retirar:')} texto="Reportar una imagen" />
        </Seccion>

        <Seccion titulo="Letra e íconos">
          <p>
            La letra es <Externo href="https://fonts.google.com/specimen/Archivo">Archivo</Externo>, de Omnibus-Type (licencia SIL OFL 1.1). Los íconos
            son de <Externo href="https://lucide.dev">Lucide</Externo> (licencia ISC).
          </p>
        </Seccion>

        <Seccion titulo="Tu privacidad">
          <p>
            Urna no pide cuentas ni datos, y no usa cookies ni rastreadores. Tus estadísticas y preferencias se guardan solo en este navegador:
            puedes borrarlas desde «Estadísticas» o con los datos del sitio.
          </p>
          <p>
            Al abrir la página, tu navegador se conecta con GitHub, que aloja el juego, y con Google Fonts, que entrega la letra. Como en cualquier
            sitio, esos servicios reciben tu dirección IP.
          </p>
        </Seccion>
      </div>
    </div>
  )
}
