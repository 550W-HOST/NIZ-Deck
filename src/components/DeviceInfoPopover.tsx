import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Cpu, Database, ShieldCheck } from 'lucide-react'
import type {
  KeymapCapture,
  NizCompanionBlocks,
  NizDeviceInfo,
} from '../domain/types'
import { formatHex } from '../domain/formatters'
import type { CompatibilityReadVerification } from '../device/compatibilityReport'
import type { NizDeviceSupport } from '../device/nizDeviceModels'
import { interpolate, useTranslation } from '../i18n'
import { cx } from '../uiStyles'

interface DeviceInfoPopoverProps {
  device: NizDeviceInfo | null
  support: NizDeviceSupport | null
  firmware: string | null
  capture: KeymapCapture | null
  companion: NizCompanionBlocks | null
  readVerification: CompatibilityReadVerification
}

const sectionHeadingClass = 'mb-2 text-[10px] font-[750] uppercase text-[#737a74]'
const rowClass = 'flex min-w-0 items-center justify-between gap-3'
const termClass = 'inline-flex min-w-0 items-center gap-1.5 text-[11px] text-ink-muted'
const descriptionClass = 'm-0 max-w-[140px] min-w-0 overflow-hidden text-right font-mono text-[11px] leading-[1.3] font-semibold text-ellipsis whitespace-nowrap text-ink'

export function DeviceInfoPopover({
  device,
  support,
  firmware,
  capture,
  companion,
  readVerification,
}: DeviceInfoPopoverProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return undefined
    const handleClickOutside = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const hasInfo = Boolean(device || capture)

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className={cx(
          'inline-flex h-[34px] cursor-pointer items-center gap-[7px] rounded-md border border-line-strong bg-surface px-3 text-[13px] font-bold text-ink',
          'transition-colors duration-120 hover:border-[#aab2aa] hover:bg-[#f1f3f0]',
        )}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <span className="max-w-[180px] overflow-hidden text-ellipsis whitespace-nowrap">
          {device?.productName ?? t.app.title}
        </span>
        {hasInfo && <ChevronDown size={14} className={cx('transition-transform', open && 'rotate-180')} />}
      </button>

      {open && hasInfo && (
        <div className="absolute top-full left-0 z-50 mt-1 w-[280px] rounded-md border border-line bg-surface shadow-lg">
          {device && (
            <section className="border-b border-line px-4 py-3">
              <h2 className={sectionHeadingClass}>{t.device.device}</h2>
              <dl className="m-0 space-y-2">
                <div className={rowClass}>
                  <dt className={termClass}><Cpu size={14} /> {t.device.firmware}</dt>
                  <dd className={descriptionClass}>{firmware ?? '—'}</dd>
                </div>
                <div className={rowClass}>
                  <dt className={termClass}>{t.device.vid}</dt>
                  <dd className={descriptionClass}>{formatHex(device.vendorId)}</dd>
                </div>
                <div className={rowClass}>
                  <dt className={termClass}>{t.device.pid}</dt>
                  <dd className={descriptionClass}>{formatHex(device.productId)}</dd>
                </div>
                <div className={rowClass}>
                  <dt className={termClass}><ShieldCheck size={14} /> {t.device.access}</dt>
                  <dd className={descriptionClass} title={support?.reason}>
                    {support?.canWrite
                      ? t.device.readWrite
                      : support?.canRead
                        ? t.device.readOnly
                        : support
                          ? t.device.metadataOnly
                          : '—'}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {companion && (companion.light ?? companion.trigger ?? companion.track) && (
            <section className="border-b border-line px-4 py-3">
              <h2 className={sectionHeadingClass}>{t.device.companion}</h2>
              <dl className="m-0 space-y-2">
                <div className={rowClass}>
                  <dt className={termClass}>{t.device.trigger}</dt>
                  <dd className={descriptionClass}>
                    {companion.trigger ? `${companion.trigger.length} bytes` : '—'}
                  </dd>
                </div>
                <div className={rowClass}>
                  <dt className={termClass}>{t.device.light}</dt>
                  <dd className={descriptionClass}>
                    {companion.light ? `${companion.light.length} bytes` : '—'}
                  </dd>
                </div>
                <div className={rowClass}>
                  <dt className={termClass}>{t.device.track}</dt>
                  <dd className={descriptionClass}>
                    {companion.track ? `${companion.track.length} bytes` : '—'}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {capture && (
            <section className="px-4 py-3">
              <h2 className={sectionHeadingClass}>{t.device.capture}</h2>
              <dl className="m-0 space-y-2">
                <div className={rowClass}>
                  <dt className={termClass}><Database size={14} /> {t.device.records}</dt>
                  <dd className={descriptionClass}>{capture.summary.recordCount}</dd>
                </div>
                <div className={rowClass}>
                  <dt className={termClass}>{t.device.assigned}</dt>
                  <dd className={descriptionClass}>{capture.summary.configuredRecords}</dd>
                </div>
                <div className={rowClass}>
                  <dt className={termClass}>{t.device.layers}</dt>
                  <dd className={descriptionClass}>{Object.keys(capture.summary.byLayer).length}</dd>
                </div>
                {readVerification.attempts > 0 && (
                  <div className={rowClass}>
                    <dt className={termClass}>{t.device.verification}</dt>
                    <dd className={descriptionClass}>
                      {readVerification.consistent === true
                        ? interpolate(t.device.readsMatch, { n: readVerification.attempts })
                        : interpolate(t.device.read, { n: readVerification.attempts })}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
