import { Cpu, Database, PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react'
import type {
  KeymapCapture,
  NizDeviceInfo,
} from '../domain/types'
import { formatHex } from '../domain/formatters'
import type { CompatibilityReadVerification } from '../device/compatibilityReport'
import type { NizDeviceSupport } from '../device/nizDeviceModels'
import { interpolate, useTranslation } from '../i18n'
import { cx } from '../uiStyles'

const sectionClass = [
  'border-b border-line px-4 py-[18px]',
  'max-[900px]:min-w-0 max-[900px]:border-r max-[900px]:border-b-0 max-[900px]:px-[14px] max-[900px]:py-3 max-[900px]:last:border-r-0',
].join(' ')
const sectionHeadingClass = 'mb-[13px] text-[10px] font-[750] uppercase text-[#737a74]'
const rowClass = 'flex min-w-0 items-center justify-between gap-3'
const termClass = 'inline-flex min-w-0 items-center gap-1.5 text-[11px] text-ink-muted'
const descriptionClass = 'm-0 max-w-[120px] min-w-0 overflow-hidden text-right font-mono text-[11px] leading-[1.3] font-semibold text-ellipsis whitespace-nowrap text-ink'

const toggleButtonClass = [
  'inline-flex size-[26px] cursor-pointer items-center justify-center rounded-[5px] border-0 bg-transparent p-0 text-[#737a74]',
  'transition-colors duration-120 hover:bg-[#e8eae6] hover:text-ink',
].join(' ')

interface DeviceRailProps {
  device: NizDeviceInfo | null
  support: NizDeviceSupport | null
  firmware: string | null
  capture: KeymapCapture | null
  readVerification: CompatibilityReadVerification
  collapsed: boolean
  onToggle: () => void
}

export function DeviceRail({
  device,
  support,
  firmware,
  capture,
  readVerification,
  collapsed,
  onToggle,
}: DeviceRailProps) {
  const { t } = useTranslation()

  if (collapsed) {
    return (
      <aside className="flex w-[40px] flex-col items-center border-r border-line bg-surface pt-2 max-[700px]:hidden">
        <button
          type="button"
          className={toggleButtonClass}
          title={t.device.expand}
          aria-label={t.device.expand}
          onClick={onToggle}
        >
          <PanelLeftOpen size={16} />
        </button>
      </aside>
    )
  }

  return (
    <aside
      className={cx(
        'flex min-w-0 flex-col border-r border-line bg-surface max-[900px]:grid max-[900px]:grid-cols-2 max-[900px]:border-r-0 max-[900px]:border-b max-[700px]:hidden',
        !(device && capture) && 'max-[900px]:grid-cols-1',
      )}
    >
      <div className="flex items-center justify-end border-b border-line px-2 py-1">
        <button
          type="button"
          className={toggleButtonClass}
          title={t.device.collapse}
          aria-label={t.device.collapse}
          onClick={onToggle}
        >
          <PanelLeftClose size={16} />
        </button>
      </div>

      {device && (
        <section className={sectionClass}>
          <h2 className={sectionHeadingClass}>{t.device.device}</h2>
          <dl className="m-0">
            <div className={rowClass}>
              <dt className={termClass}><Cpu size={14} /> {t.device.firmware}</dt>
              <dd className={descriptionClass}>{firmware ?? '—'}</dd>
            </div>
            <div className={cx(rowClass, 'mt-[11px]')}>
              <dt className={termClass}>{t.device.vid}</dt>
              <dd className={descriptionClass}>{formatHex(device.vendorId)}</dd>
            </div>
            <div className={cx(rowClass, 'mt-[11px]')}>
              <dt className={termClass}>{t.device.pid}</dt>
              <dd className={descriptionClass}>{formatHex(device.productId)}</dd>
            </div>
            <div className={cx(rowClass, 'mt-[11px]')}>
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

      {capture && (
        <section className={sectionClass}>
          <h2 className={sectionHeadingClass}>{t.device.capture}</h2>
          <dl className="m-0">
            <div className={rowClass}>
              <dt className={termClass}><Database size={14} /> {t.device.records}</dt>
              <dd className={descriptionClass}>{capture.summary.recordCount}</dd>
            </div>
            <div className={cx(rowClass, 'mt-[11px]')}>
              <dt className={termClass}>{t.device.assigned}</dt>
              <dd className={descriptionClass}>{capture.summary.configuredRecords}</dd>
            </div>
            <div className={cx(rowClass, 'mt-[11px]')}>
              <dt className={termClass}>{t.device.layers}</dt>
              <dd className={descriptionClass}>{Object.keys(capture.summary.byLayer).length}</dd>
            </div>
            {readVerification.attempts > 0 && (
              <div className={cx(rowClass, 'mt-[11px]')}>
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
    </aside>
  )
}
