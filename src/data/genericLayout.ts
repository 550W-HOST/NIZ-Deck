import type { KeyboardLayout, PhysicalKey } from '../domain/keyboardLayout'
import { isSupportedNizKeyCount, type NizSupportedKeyCount } from '../device/nizDeviceModels'

const genericLayoutCache = new Map<number, KeyboardLayout>()

/**
 * Fallback physical layout for key counts without a hand-drawn map
 * (82 / 99 / 104 / 108). Keys are laid out left-to-right in row-major
 * order so capture, inspection, and draft editing work before a
 * dedicated map lands.
 */
export function genericKeyboardLayout(keyCount: number): KeyboardLayout | null {
  if (!isSupportedNizKeyCount(keyCount)) return null
  const cached = genericLayoutCache.get(keyCount)
  if (cached) return cached

  const count = keyCount as NizSupportedKeyCount
  const columns = count >= 99 ? 16 : 15
  const keys: PhysicalKey[] = []
  for (let position = 1; position <= count; position += 1) {
    const index = position - 1
    keys.push({
      position,
      label: `#${position}`,
      x: index % columns,
      y: Math.floor(index / columns),
      width: 1,
      height: 1,
    })
  }
  const layout: KeyboardLayout = {
    id: `generic-${count}`,
    name: `${count}-key generic`,
    shortName: `${count}`,
    keyCount: count,
    width: columns,
    height: Math.ceil(count / columns),
    keys,
  }
  genericLayoutCache.set(count, layout)
  return layout
}
