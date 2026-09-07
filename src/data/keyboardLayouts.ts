import type {
  KeyboardLayout,
  LayoutDetectionContext,
  LayoutSelection,
  ResolvedKeyboardLayout,
} from '../domain/keyboardLayout'
import {
  detectNizDeviceKeyCount,
  isKnownNiz66Device,
  isSupportedNizKeyCount,
} from '../device/nizDeviceModels'
import { genericKeyboardLayout } from './genericLayout'
import { NIZ_68_LAYOUT } from './layout68'
import { NIZ_84_LAYOUT } from './layout84'
import { NIZ_87_LAYOUT } from './layout87'

export const KEYBOARD_LAYOUTS: readonly KeyboardLayout[] = [
  NIZ_68_LAYOUT,
  NIZ_84_LAYOUT,
  NIZ_87_LAYOUT,
]

function findLayout(id: string): KeyboardLayout | undefined {
  const physical = KEYBOARD_LAYOUTS.find((layout) => layout.id === id)
  if (physical) return physical
  const genericMatch = /^generic-(\d+)$/.exec(id)
  if (genericMatch) {
    const keyCount = Number(genericMatch[1])
    if (isSupportedNizKeyCount(keyCount)) return genericKeyboardLayout(keyCount) ?? undefined
  }
  return undefined
}

function layoutForKeyCount(keyCount: number): KeyboardLayout | null {
  const physical = KEYBOARD_LAYOUTS.find((layout) => layout.keyCount === keyCount)
  if (physical) return physical
  if (isSupportedNizKeyCount(keyCount)) return genericKeyboardLayout(keyCount)
  return null
}

export function detectKeyboardLayout({
  device,
  capture,
}: LayoutDetectionContext): ResolvedKeyboardLayout | null {
  if (isKnownNiz66Device(device)) return null

  const deviceKeyCount = detectNizDeviceKeyCount(device)
  if (deviceKeyCount) {
    const layout = layoutForKeyCount(deviceKeyCount)
    if (layout) return { layout, source: 'device' }
  }

  const capturedKeyCount = capture?.summary.maxPosition
  if (capturedKeyCount !== undefined) {
    const capturedLayout = layoutForKeyCount(capturedKeyCount)
    if (capturedLayout) return { layout: capturedLayout, source: 'capture' }
  }

  return null
}

export function resolveKeyboardLayout(
  selection: LayoutSelection,
  context: LayoutDetectionContext,
): ResolvedKeyboardLayout {
  if (selection !== 'auto') {
    return {
      layout: findLayout(selection) ?? NIZ_68_LAYOUT,
      source: 'manual',
    }
  }

  return detectKeyboardLayout(context) ?? {
    layout: NIZ_68_LAYOUT,
    source: 'fallback',
  }
}

export function physicalKeyAt(
  layout: KeyboardLayout,
  position: number,
) {
  return layout.keys.find((key) => key.position === position)
}
