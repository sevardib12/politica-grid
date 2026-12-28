import type { Criterion } from '../utils/criteria.ts'
import { PartyLogo } from './PartyLogo.tsx'

/** Con palabras más largas que esto («vicepresidencial») se permite el guion; las cortas pasan enteras a otra línea. */
const PALABRA_LARGA = 11
/** Deja cortar después de la barra en «Tolima/Huila», pero no en «Senador/a». */
const conCortes = (texto: string) => texto.replace(/\/(?=\p{L}{3})/gu, '/\u200B')

/**
 * Encabezado de fila o columna del tarjetón, impreso en tinta: categoría + nombre del criterio. Si el criterio
 * es un partido, se muestra además su logo. Las columnas llevan un filete abajo; las filas, a la derecha.
 * En móvil la letra se condensa (Archivo tiene eje de ancho) para que quepa sin bajar de 10 px.
 */
export function CriterionHeader({ criterion, eje }: { criterion: Criterion; eje: 'fila' | 'columna' }) {
  const columna = eje === 'columna'
  const guion = criterion.label.split(/[\s/]+/).some((w) => w.length > PALABRA_LARGA)
  return (
    <div
      className={`flex min-w-0 flex-col gap-1 border-tinta sm:gap-1.5 ${
        columna ? 'items-center justify-end border-b-2 px-0.5 pb-2 text-center sm:px-1 sm:pb-2.5' : 'items-start justify-center border-r-2 pr-1.5 text-left sm:pr-2.5'
      }`}
    >
      {criterion.partido && <PartyLogo partyName={criterion.partido} size="md" decorative />}
      <span className="max-w-full break-words text-balance text-[10.5px] font-extrabold uppercase leading-tight tracking-[0.02em] text-tinta-azul [font-stretch:68%] sm:text-[10px] sm:tracking-[0.14em] sm:[font-stretch:100%]">
        {criterion.tag}
      </span>
      <span className={`max-w-full break-words text-balance text-[12.5px] font-extrabold leading-tight text-tinta [font-stretch:77%] sm:text-[15px] sm:[font-stretch:100%] ${guion ? 'max-sm:hyphens-auto max-sm:[hyphenate-limit-chars:12]' : ''}`}>
        {conCortes(criterion.label)}
      </span>
    </div>
  )
}
