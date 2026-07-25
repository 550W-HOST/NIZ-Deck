import type { NizKeyAction } from './types'
import { keycodeName } from '../data/nizKeycodes'
import { interpolate } from '../i18n'

export interface FormatterT {
  notLoaded: string
  unassigned: string
  macro: string
  unknownAction: string
  unknown: string
}

export interface LayerT {
  base: string
  rightFn: string
  leftFn: string
  layer: string
}

const BOARD_KEYCODE_LABELS: Readonly<Record<number, string>> = {
  27: 'Bksp',
  42: 'Caps',
  55: 'LShift',
  66: 'RShift',
  67: 'LCtrl',
  68: 'LWin',
  69: 'LAlt',
  71: 'RAlt',
  72: 'RWin',
  74: 'RCtrl',
  78: 'PrtSc',
  79: 'ScrLk',
  83: 'PgUp',
  86: 'PgDn',
  91: 'NumLock',
  92: 'Num /',
  93: 'Num *',
  107: 'Num Enter',
  108: 'Next',
  109: 'Previous',
  110: 'Media Stop',
  111: 'Play/Pause',
  113: 'Vol +',
  114: 'Vol -',
  126: 'Mouse ←',
  127: 'Mouse →',
  128: 'Mouse ↑',
  129: 'Mouse ↓',
  133: 'Wheel ↑',
  134: 'Wheel ↓',
  144: 'Bright -',
  145: 'Bright +',
  156: 'R Fn',
  166: 'L Fn',
  168: 'BT 1',
  169: 'BT 2',
  170: 'BT 3',
}

export function actionLabel(action: NizKeyAction | undefined, t?: FormatterT): string {
  if (!action) return t?.notLoaded ?? 'Not loaded'
  if (action.kind === 'unset') return t?.unassigned ?? 'Unassigned'
  if (action.kind === 'keys') return action.keycodes.map(keycodeName).join(' + ')
  if (action.kind === 'emulate') return action.keycodes.map(keycodeName).join(' → ')
  if (action.kind === 'macro') {
    const modeLabel = action.repeatMode === 'count' ? `×${action.repeatCount}` : action.repeatMode
    if (t) return interpolate(t.macro, { mode: modeLabel, count: action.events.length })
    return `Macro (${modeLabel}) · ${action.events.length} events`
  }
  return t?.unknownAction ?? 'Unknown action'
}

function boardKeycodeLabel(keycode: number): string {
  return BOARD_KEYCODE_LABELS[keycode] ?? keycodeName(keycode)
}

export function boardActionLabel(action: NizKeyAction, t?: FormatterT): string {
  if (action.kind === 'unset') return '—'
  if (action.kind === 'keys') {
    return action.keycodes.length > 0
      ? action.keycodes.map(boardKeycodeLabel).join('+')
      : '—'
  }
  if (action.kind === 'emulate') {
    return action.keycodes.length > 0
      ? action.keycodes.map(boardKeycodeLabel).join('→')
      : '—'
  }
  if (action.kind === 'macro') {
    const prefix = action.repeatMode === 'count' ? `M×${action.repeatCount}` : `M:${action.repeatMode[0]}`
    return `${prefix} ${action.events.length}`
  }
  return t?.unknown ?? 'Unknown'
}

export function layerName(layer: number, t?: LayerT): string {
  if (layer === 1) return t?.base ?? 'Base'
  if (layer === 2) return t?.rightFn ?? 'Right Fn'
  if (layer === 3) return t?.leftFn ?? 'Left Fn'
  if (t) return interpolate(t.layer, { n: layer })
  return `Layer ${layer}`
}

export function formatHex(value: number, width = 4): string {
  return `0x${value.toString(16).padStart(width, '0').toUpperCase()}`
}
