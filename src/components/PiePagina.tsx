/**
 * Pie de todas las pantallas: el aviso corto y el enlace a #/creditos. Durante una partida el enlace abre otra
 * pestaña, porque cambiar de ruta la terminaría.
 */
export function PiePagina({ enJuego }: { enJuego: boolean }) {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pb-8 pt-2 text-[13px] leading-relaxed text-slate-400 sm:px-6">
      <p className="border-t border-line pt-4">
        Juego independiente, sin relación con partidos, candidatos ni entidades del Estado.{' '}
        <a
          href="#/creditos"
          {...(enJuego ? { target: '_blank', rel: 'noopener' } : {})}
          className="inline-block py-1 font-semibold text-slate-200 underline underline-offset-2 hover:text-slate-50"
        >
          Fuentes, créditos y aviso
        </a>
      </p>
    </footer>
  )
}
