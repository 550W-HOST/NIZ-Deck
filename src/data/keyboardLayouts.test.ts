import { describe, expect, it } from 'vitest'
import { NIZ_68_LAYOUT } from './layout68'
import { NIZ_84_LAYOUT } from './layout84'
import { NIZ_87_LAYOUT } from './layout87'
import {
  KEYBOARD_LAYOUTS,
  detectKeyboardLayout,
  physicalKeyAt,
  resolveKeyboardLayout,
} from './keyboardLayouts'
import type { KeymapCapture, NizDeviceInfo } from '../domain/types'

const niz68Device: NizDeviceInfo = {
  productName: '68pro',
  vendorId: 0x0483,
  productId: 0x5532,
  collections: [],
}

const niz84Device: NizDeviceInfo = {
  productName: '84EC(S)BLe',
  vendorId: 0x0483,
  productId: 0x5129,
  collections: [],
}

const niz87Device: NizDeviceInfo = {
  productName: '87EC(S)BLe',
  vendorId: 0x0483,
  productId: 0xffff,
  collections: [],
}

function captureWithMaxPosition(maxPosition: number): KeymapCapture {
  return {
    schemaVersion: 1,
    capturedAt: '2026-07-17T00:00:00.000Z',
    device: {
      productName: 'Unknown NIZ',
      vendorId: 0x0483,
      productId: 0xffff,
      collections: [],
    },
    firmware: null,
    summary: {
      recordCount: 0,
      configuredRecords: 0,
      maxPosition,
      byLayer: {},
      byAction: { unset: 0, keys: 0, emulate: 0, macro: 0, unknown: 0 },
    },
    rawReports: [],
    records: [],
    otherReports: [],
  }
}

describe('keyboard layout resolution', () => {
  it('registers all supported physical layouts', () => {
    expect(KEYBOARD_LAYOUTS.map(({ keyCount }) => keyCount)).toEqual([68, 84, 87])
  })

  it('resolves a generic layout for counts without a hand-drawn map', () => {
    for (const keyCount of [82, 99, 104, 108] as const) {
      const byCapture = resolveKeyboardLayout('auto', {
        device: null,
        capture: captureWithMaxPosition(keyCount),
      })
      expect(byCapture.source).toBe('capture')
      expect(byCapture.layout.keyCount).toBe(keyCount)
      expect(byCapture.layout.keys).toHaveLength(keyCount)
      expect(physicalKeyAt(byCapture.layout, keyCount)).toBeDefined()
      expect(physicalKeyAt(byCapture.layout, keyCount + 1)).toBeUndefined()
    }
  })

  it('resolves a generic layout manually by id', () => {
    const result = resolveKeyboardLayout('generic-108', { device: null, capture: null })
    expect(result.layout.keyCount).toBe(108)
    expect(result.source).toBe('manual')
  })

  it('detects the connected NIZ 68pro by product name', () => {
    const result = resolveKeyboardLayout('auto', {
      device: niz68Device,
      capture: null,
    })

    expect(result.layout.id).toBe(NIZ_68_LAYOUT.id)
    expect(result.source).toBe('device')
  })

  it('allows the layout to be selected manually', () => {
    const result = resolveKeyboardLayout(NIZ_87_LAYOUT.id, {
      device: null,
      capture: null,
    })

    expect(result.layout).toBe(NIZ_87_LAYOUT)
    expect(result.source).toBe('manual')
  })

  it('detects the NIZ 84EC by PID and product name', () => {
    const byPid = resolveKeyboardLayout('auto', {
      device: { ...niz84Device, productName: 'NIZ keyboard' },
      capture: null,
    })
    const byName = resolveKeyboardLayout('auto', {
      device: { ...niz84Device, productId: 0xffff },
      capture: null,
    })

    expect(byPid).toEqual({ layout: NIZ_84_LAYOUT, source: 'device' })
    expect(byName).toEqual({ layout: NIZ_84_LAYOUT, source: 'device' })
  })

  it('detects an 84-key layout from a completed capture', () => {
    const result = resolveKeyboardLayout('auto', {
      device: null,
      capture: captureWithMaxPosition(84),
    })

    expect(result).toEqual({ layout: NIZ_84_LAYOUT, source: 'capture' })
  })

  it('detects an 87-key layout by product name or completed capture', () => {
    const byName = ['NIZ 87', '87EC(S)BLe', 'NIZ X87 RGB'].map((productName) => (
      resolveKeyboardLayout('auto', {
        device: { ...niz87Device, productName },
        capture: null,
      })
    ))
    const byCapture = resolveKeyboardLayout('auto', {
      device: null,
      capture: captureWithMaxPosition(87),
    })

    expect(byName).toEqual(Array.from({ length: 3 }, () => ({
      layout: NIZ_87_LAYOUT,
      source: 'device',
    })))
    expect(byCapture).toEqual({ layout: NIZ_87_LAYOUT, source: 'capture' })
  })

  it('does not classify the known 0x512A 66-key model as 84', () => {
    const result = detectKeyboardLayout({
      device: { ...niz84Device, productId: 0x512a },
      capture: captureWithMaxPosition(84),
    })

    expect(result).toBeNull()
  })

  it('finds physical keys through the resolved layout', () => {
    expect(physicalKeyAt(NIZ_68_LAYOUT, 68)?.label).toBe('→')
    expect(physicalKeyAt(NIZ_68_LAYOUT, 69)).toBeUndefined()
    expect(physicalKeyAt(NIZ_84_LAYOUT, 84)?.label).toBe('→')
    expect(physicalKeyAt(NIZ_87_LAYOUT, 87)?.label).toBe('→')
  })
})
