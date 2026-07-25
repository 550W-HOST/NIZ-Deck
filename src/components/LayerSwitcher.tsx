import { ChevronLeft, ChevronRight } from 'lucide-react'
import { layerName } from '../domain/formatters'
import { useTranslation } from '../i18n'
import { cx } from '../uiStyles'

interface LayerSwitcherProps {
  layers: readonly number[]
  activeLayer: number
  onChange(layer: number, direction?: 'previous' | 'next'): void
}

export function LayerSwitcher({ layers, activeLayer, onChange }: LayerSwitcherProps) {
  const { t } = useTranslation()
  const currentIndex = layers.indexOf(activeLayer)
  const prevLayer = layers[currentIndex - 1]
  const nextLayer = layers[currentIndex + 1]

  return (
    <div
      className={cx(
        'pointer-events-auto absolute bottom-4 left-1/2 z-20 -translate-x-1/2',
        'flex items-center gap-0.5 rounded-full border border-white/60 bg-white/72 p-1',
        'shadow-[0_4px_24px_rgba(20,25,21,0.13),0_1px_4px_rgba(20,25,21,0.08)]',
        '[backdrop-filter:blur(14px)_saturate(1.6)]',
        'transition-shadow duration-200 hover:shadow-[0_6px_32px_rgba(20,25,21,0.17),0_2px_6px_rgba(20,25,21,0.1)]',
      )}
      role="group"
      aria-label={t.layers.tablistAria}
    >
      <button
        type="button"
        className={cx(
          'inline-flex size-[30px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-ink-muted',
          'transition-colors duration-120 enabled:hover:bg-black/6 enabled:hover:text-ink',
          'disabled:cursor-default disabled:opacity-30',
        )}
        disabled={prevLayer === undefined}
        onClick={() => prevLayer !== undefined && onChange(prevLayer, 'previous')}
        aria-label={t.layers.previous}
      >
        <ChevronLeft size={16} strokeWidth={2.4} />
      </button>

      <span
        className={cx(
          'min-w-[72px] select-none px-2 py-1 text-center text-[11px] font-[700] tracking-wide text-ink',
        )}
        aria-live="polite"
      >
        {layerName(activeLayer, t.layers)}
      </span>

      <button
        type="button"
        className={cx(
          'inline-flex size-[30px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-ink-muted',
          'transition-colors duration-120 enabled:hover:bg-black/6 enabled:hover:text-ink',
          'disabled:cursor-default disabled:opacity-30',
        )}
        disabled={nextLayer === undefined}
        onClick={() => nextLayer !== undefined && onChange(nextLayer, 'next')}
        aria-label={t.layers.next}
      >
        <ChevronRight size={16} strokeWidth={2.4} />
      </button>
    </div>
  )
}
