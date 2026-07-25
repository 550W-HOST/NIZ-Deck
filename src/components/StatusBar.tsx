import { AlertCircle, CheckCircle2, Circle, LoaderCircle } from 'lucide-react'
import type { DeviceStatus } from '../domain/types'
import { useTranslation } from '../i18n'
import { cx } from '../uiStyles'

interface StatusBarProps {
  status: DeviceStatus
  progressRecords: number
  progressTotal: number
  error: string | null
}

export function StatusBar({
  status,
  progressRecords,
  progressTotal,
  error,
}: StatusBarProps) {
  const { t } = useTranslation()
  const statusText: Record<DeviceStatus, string> = {
    unsupported: t.status.unsupported,
    disconnected: t.status.disconnected,
    connecting: t.status.connecting,
    'inspection-only': t.status.inspectionOnly,
    'reading-version': t.status.readingVersion,
    'reading-keymap': t.status.readingKeymap,
    'validating-write': t.status.validatingWrite,
    'writing-keymap': t.status.writingKeymap,
    'verifying-keymap': t.status.verifyingKeymap,
    ready: t.status.ready,
    error: t.status.error,
  }
  const busy = status === 'connecting'
    || status.startsWith('reading-')
    || status === 'validating-write'
    || status === 'writing-keymap'
    || status === 'verifying-keymap'
  const showsRecordProgress = status === 'reading-keymap'
    || status === 'writing-keymap'
    || status === 'verifying-keymap'
  const Icon = status === 'ready'
    ? CheckCircle2
    : status === 'error' || status === 'unsupported'
      ? AlertCircle
      : busy
        ? LoaderCircle
        : Circle
  const statusTone = status === 'ready'
    ? 'text-success'
    : status === 'error' || status === 'unsupported'
      ? 'text-danger'
      : busy || status === 'inspection-only'
        ? 'text-warning'
        : 'text-[#707770]'

  return (
    <footer
      className="flex min-w-0 items-center justify-start gap-4 border-t border-line bg-[#fafbfa] px-3 text-[9px] text-[#707770]"
      data-status-bar
      data-status={status}
    >
      <div className={cx('flex min-w-0 items-center gap-1.5', statusTone)}>
        <Icon
          size={13}
          className={busy ? 'animate-spin [animation-duration:900ms]' : undefined}
        />
        <span className="overflow-hidden text-ellipsis whitespace-nowrap">
          {error ?? statusText[status]}
        </span>
        {showsRecordProgress && (
          <strong className="text-[9px] text-ink">
            {progressRecords}{progressTotal > 0 ? ` / ${progressTotal}` : ''}{t.status.records}
          </strong>
        )}
      </div>
    </footer>
  )
}
