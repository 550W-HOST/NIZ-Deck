import { describe, expect, it } from 'vitest'
import { actionLabel, boardActionLabel } from './formatters'

describe('key action labels', () => {
  it('keeps descriptive labels for inspectors and accessibility', () => {
    expect(actionLabel({ kind: 'keys', keycodes: [67, 43] })).toBe('Left Ctrl + A')
    expect(actionLabel({ kind: 'emulate', delayMs: 20, keycodes: [43, 44] }))
      .toBe('A → S')
    expect(actionLabel({
      kind: 'macro',
      repeatMode: 'count',
      repeatCount: 3,
      recordedDelay: false,
      automaticDelayMs: 20,
      events: [{ keycode: 43 }, { keycode: 44 }],
    })).toBe('Macro (×3) · 2 events')
    expect(actionLabel({
      kind: 'macro',
      repeatMode: 'hold',
      repeatCount: 1,
      recordedDelay: false,
      automaticDelayMs: 20,
      events: [{ keycode: 43 }],
    })).toBe('Macro (hold) · 1 events')
    expect(actionLabel({
      kind: 'macro',
      repeatMode: 'toggle',
      repeatCount: 1,
      recordedDelay: false,
      automaticDelayMs: 20,
      events: [{ keycode: 43 }],
    })).toBe('Macro (toggle) · 1 events')
  })

  it('formats compact labels for the keyboard surface', () => {
    expect(boardActionLabel({ kind: 'unset' })).toBe('—')
    expect(boardActionLabel({ kind: 'keys', keycodes: [67, 43] })).toBe('LCtrl+A')
    expect(boardActionLabel({ kind: 'emulate', delayMs: 20, keycodes: [43, 44] }))
      .toBe('A→S')
    expect(boardActionLabel({
      kind: 'macro',
      repeatMode: 'count',
      repeatCount: 2,
      recordedDelay: false,
      automaticDelayMs: 20,
      events: [{ keycode: 43 }, { keycode: 44 }],
    })).toBe('M×2 2')
    expect(boardActionLabel({
      kind: 'macro',
      repeatMode: 'hold',
      repeatCount: 1,
      recordedDelay: false,
      automaticDelayMs: 20,
      events: [{ keycode: 43 }, { keycode: 44 }],
    })).toBe('M:h 2')
    expect(boardActionLabel({
      kind: 'macro',
      repeatMode: 'toggle',
      repeatCount: 1,
      recordedDelay: false,
      automaticDelayMs: 20,
      events: [{ keycode: 43 }],
    })).toBe('M:t 1')
    expect(boardActionLabel({ kind: 'unknown', data: [1, 2] })).toBe('Unknown')
  })
})
