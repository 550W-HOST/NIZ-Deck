import { describe, expect, it } from 'vitest'
import type { KeymapCapture, KeymapRecord, NizDeviceInfo } from '../domain/types'
import type { DraftAssignmentChange } from '../domain/keymapDraft'
import {
  NIZ_COMMAND,
  parseKeymapRecord,
  summarizeKeymap,
} from '../protocol/nizProtocol'
import {
  compareCompleteKeymapCaptures,
  encodeKeymapCommit,
  mergeDraftChangesIntoCapture,
  validateCompleteKeymapCapture,
} from './keymapWriteGuard'

const device68: NizDeviceInfo = {
  productName: '68pro',
  vendorId: 0x0483,
  productId: 0x5532,
  collections: [],
}

const device84: NizDeviceInfo = {
  productName: '84EC(S)BLe',
  vendorId: 0x0483,
  productId: 0x5129,
  collections: [],
}

const device87: NizDeviceInfo = {
  productName: '87EC(S)BLe',
  vendorId: 0x0483,
  productId: 0xffff,
  collections: [],
}

const device66: NizDeviceInfo = {
  productName: '66EC',
  vendorId: 0x0483,
  productId: 0x512a,
  collections: [],
}

function makeRecord(layer: number, position: number, keyCount: number): KeymapRecord {
  const raw = Array.from({ length: 64 }, () => 0)
  raw[1] = NIZ_COMMAND.KEY_DATA
  raw[2] = layer
  raw[3] = position
  raw[4] = 0
  raw[5] = 1
  raw[6] = ((layer * keyCount + position) % 250) + 1
  return parseKeymapRecord(raw)
}

function makeCapture({
  layerCount = 3,
  keyCount = 68,
  device = device68,
}: {
  layerCount?: number
  keyCount?: 68 | 84 | 87
  device?: NizDeviceInfo
} = {}): KeymapCapture {
  const records = Array.from({ length: layerCount }, (_, layerIndex) => (
    Array.from({ length: keyCount }, (_, positionIndex) => (
      makeRecord(layerIndex + 1, positionIndex + 1, keyCount)
    ))
  )).flat()
  return {
    schemaVersion: 1,
    capturedAt: '2026-07-16T00:00:00.000Z',
    device,
    firmware: `${device.productName};test;`,
    summary: summarizeKeymap(records),
    rawReports: records.map((record) => record.raw),
    records,
    otherReports: [],
  }
}

describe('complete keymap write guard', () => {
  it('accepts and orders one complete 68-key, three-layer capture', () => {
    const capture = makeCapture()
    capture.records.reverse()
    const records = validateCompleteKeymapCapture(capture)

    expect(records).toHaveLength(204)
    expect(records[0]).toMatchObject({ layer: 1, position: 1 })
    expect(records.at(-1)).toMatchObject({ layer: 3, position: 68 })
  })

  it('rejects incomplete and malformed captures before 0xF1 can be sent', () => {
    const incomplete = makeCapture()
    incomplete.records.splice(-2)
    expect(() => validateCompleteKeymapCapture(incomplete)).toThrow(/Expected 204/)

    const malformed = makeCapture()
    malformed.records[0]!.raw.pop()
    expect(() => validateCompleteKeymapCapture(malformed)).toThrow(/64-byte/)
  })

  it('accepts the observed stable nine-layer capture with one omitted record', () => {
    const capture = makeCapture({ layerCount: 9 })
    capture.records.splice(100, 1)

    expect(validateCompleteKeymapCapture(capture)).toHaveLength(611)
  })

  it('accepts and orders a complete 84-key capture', () => {
    const capture = makeCapture({ keyCount: 84, device: device84 })
    capture.records.reverse()

    const records = validateCompleteKeymapCapture(capture)
    expect(records).toHaveLength(252)
    expect(records[0]).toMatchObject({ layer: 1, position: 1 })
    expect(records.at(-1)).toMatchObject({ layer: 3, position: 84 })
  })

  it('accepts and orders a complete 87-key capture', () => {
    const capture = makeCapture({ keyCount: 87, device: device87 })
    capture.records.reverse()

    const records = validateCompleteKeymapCapture(capture)
    expect(records).toHaveLength(261)
    expect(records[0]).toMatchObject({ layer: 1, position: 1 })
    expect(records.at(-1)).toMatchObject({ layer: 3, position: 87 })
  })

  it('rejects truncated 84-key and known 66-key captures', () => {
    const truncated84 = makeCapture({ keyCount: 68, device: device84 })
    expect(() => validateCompleteKeymapCapture(truncated84)).toThrow(/Expected a 84-key/)

    const unsupported66 = makeCapture({ keyCount: 68, device: device66 })
    expect(() => validateCompleteKeymapCapture(unsupported66)).toThrow(/66-key.*not supported/)
  })

  it('encodes the required all-0xF6 commit payload', () => {
    const report = encodeKeymapCommit()
    expect(report).toHaveLength(64)
    expect(report[0]).toBe(0)
    expect(Array.from(report.slice(1)).every((byte) => byte === 0xf6)).toBe(true)
  })

  it('compares read-back data by layer, position, and raw bytes', () => {
    const expected = makeCapture()
    const matching = makeCapture()
    matching.records.reverse()
    expect(compareCompleteKeymapCaptures(expected, matching).mismatches).toEqual([])

    const changed = makeCapture()
    changed.records[70]!.raw[6] ^= 0xff
    expect(compareCompleteKeymapCaptures(expected, changed).mismatches).toEqual([{
      layer: 2,
      position: 3,
      reason: 'bytes',
      byteIndex: 6,
      expected: expected.records[70]!.raw[6],
      actual: changed.records[70]!.raw[6],
    }])
  })
})

describe('mergeDraftChangesIntoCapture', () => {
  it('returns the original capture when there are no changes', () => {
    const capture = makeCapture()
    const merged = mergeDraftChangesIntoCapture(capture, [])
    expect(merged).toBe(capture)
  })

  it('encodes edited actions into records while preserving untouched records', () => {
    const capture = makeCapture()
    const originalRecord = capture.records[0]!
    const changes: DraftAssignmentChange[] = [{
      layer: 1,
      position: 1,
      original: originalRecord.action,
      assignment: { kind: 'keys', keycodes: [0x04, 0x05] },
    }]

    const merged = mergeDraftChangesIntoCapture(capture, changes)

    expect(merged.records).toHaveLength(capture.records.length)
    const editedRecord = merged.records.find(
      (r) => r.layer === 1 && r.position === 1,
    )!
    expect(editedRecord.action).toEqual({ kind: 'keys', keycodes: [0x04, 0x05] })
    expect(editedRecord.raw[1]).toBe(NIZ_COMMAND.KEY_DATA)
    expect(editedRecord.raw[2]).toBe(1)
    expect(editedRecord.raw[3]).toBe(1)
    expect(editedRecord.raw[5]).toBe(2)
    expect(editedRecord.raw[6]).toBe(0x04)
    expect(editedRecord.raw[7]).toBe(0x05)

    const untouched = merged.records.find(
      (r) => r.layer === 1 && r.position === 2,
    )!
    const originalUntouched = capture.records.find(
      (r) => r.layer === 1 && r.position === 2,
    )!
    expect(untouched.raw).toEqual(originalUntouched.raw)
  })

  it('produces a capture that passes full validation', () => {
    const capture = makeCapture()
    const changes: DraftAssignmentChange[] = [
      {
        layer: 1,
        position: 5,
        original: { kind: 'keys', keycodes: [10] },
        assignment: { kind: 'keys', keycodes: [20, 30] },
      },
      {
        layer: 2,
        position: 10,
        original: { kind: 'keys', keycodes: [40] },
        assignment: { kind: 'unset' },
      },
    ]

    const merged = mergeDraftChangesIntoCapture(capture, changes)
    const validated = validateCompleteKeymapCapture(merged)
    expect(validated).toHaveLength(204)
  })

  it('handles emulate and macro action changes', () => {
    const capture = makeCapture()
    const changes: DraftAssignmentChange[] = [
      {
        layer: 1,
        position: 1,
        original: { kind: 'keys', keycodes: [1] },
        assignment: { kind: 'emulate', delayMs: 100, keycodes: [0x04] },
      },
      {
        layer: 1,
        position: 2,
        original: { kind: 'keys', keycodes: [2] },
        assignment: {
          kind: 'macro',
          repeatMode: 'count',
          repeatCount: 1,
          recordedDelay: false,
          automaticDelayMs: 0,
          events: [{ keycode: 0x04 }, { keycode: 0x05 }],
        },
      },
    ]

    const merged = mergeDraftChangesIntoCapture(capture, changes)
    const emulateRecord = merged.records.find(
      (r) => r.layer === 1 && r.position === 1,
    )!
    expect(emulateRecord.action).toEqual({
      kind: 'emulate',
      delayMs: 100,
      keycodes: [0x04],
    })

    const macroRecord = merged.records.find(
      (r) => r.layer === 1 && r.position === 2,
    )!
    expect(macroRecord.action).toMatchObject({
      kind: 'macro',
      repeatMode: 'count',
      events: [{ keycode: 0x04 }, { keycode: 0x05 }],
    })
  })

  it('updates summary to reflect edited actions', () => {
    const capture = makeCapture()
    const changes: DraftAssignmentChange[] = [{
      layer: 1,
      position: 1,
      original: capture.records[0]!.action,
      assignment: { kind: 'unset' },
    }]

    const merged = mergeDraftChangesIntoCapture(capture, changes)
    expect(merged.summary.byAction.unset).toBe(capture.summary.byAction.unset + 1)
    expect(merged.summary.byAction.keys).toBe(capture.summary.byAction.keys - 1)
  })
})
