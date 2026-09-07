import { describe, expect, it } from 'vitest'
import type { NizKeyAction } from '../domain/types'
import {
  NIZ_CHUNK_DATA_CAPACITY,
  NIZ_COMMAND,
  NIZ_LIGHT_BLOCK_LENGTH,
  NIZ_TRACK_BLOCK_LENGTH,
  NIZ_TRIGGER_BLOCK_LENGTH,
  chunkDrtBlock,
  decodeVersion,
  encodeCommand,
  encodeDrtDataChunk,
  encodeDrtRequest,
  encodeKeymapRecord,
  packetType,
  parseDrtDataChunk,
  parseKeymapRecord,
  summarizeKeymap,
} from './nizProtocol'

const versionReport = [
  0x00, 0xf9, 0x36, 0x38, 0x70, 0x72, 0x6f, 0x28,
  0x53, 0x29, 0x42, 0x54, 0x3b, 0x56, 0x31, 0x2e,
  0x30, 0x2e, 0x33, 0x48, 0x3b, 0x56, 0x32, 0x2e,
  0x30, 0x3b, 0x00,
]

describe('NIZ protocol', () => {
  it('encodes a 64-byte command report', () => {
    const report = encodeCommand(NIZ_COMMAND.VERSION)
    expect(report).toHaveLength(64)
    expect(Array.from(report.slice(0, 3))).toEqual([0x00, 0xf9, 0x00])
  })

  it('decodes the observed 68pro firmware response', () => {
    expect(decodeVersion(versionReport)).toBe('68pro(S)BT;V1.0.3H;V2.0;')
  })

  it('accepts both observed data-end framing variants', () => {
    expect(packetType([0x00, 0xf6])).toBe(NIZ_COMMAND.DATA_END)
    expect(packetType([0xf6, 0xf6])).toBe(NIZ_COMMAND.DATA_END)
  })

  it('parses simultaneous keys and sequential key actions', () => {
    const keys = parseKeymapRecord([
      0x00, 0xf0, 0x01, 0x04, 0x00, 0x03, 0x04, 0x05, 0x06,
    ])
    const emulate = parseKeymapRecord([
      0x00, 0xf0, 0x02, 0x05, 0x01, 0x00, 0x64, 0x02, 0x14, 0x15,
    ])

    expect(keys.action).toEqual({ kind: 'keys', keycodes: [4, 5, 6] })
    expect(emulate.action).toEqual({
      kind: 'emulate',
      delayMs: 100,
      keycodes: [20, 21],
    })
    expect(summarizeKeymap([keys, emulate])).toMatchObject({
      recordCount: 2,
      configuredRecords: 2,
      maxPosition: 5,
      byLayer: { 1: 1, 2: 1 },
    })
  })
})

describe('encodeKeymapRecord', () => {
  function roundTrip(action: NizKeyAction, layer = 1, position = 4, functionType?: number) {
    const encoded = encodeKeymapRecord(layer, position, action, functionType)
    return parseKeymapRecord(Array.from(encoded))
  }

  it('produces a 64-byte report with correct header', () => {
    const report = encodeKeymapRecord(2, 5, { kind: 'keys', keycodes: [0x04] })
    expect(report).toHaveLength(64)
    expect(report[0]).toBe(0x00)
    expect(report[1]).toBe(NIZ_COMMAND.KEY_DATA)
    expect(report[2]).toBe(2)
    expect(report[3]).toBe(5)
  })

  it('round-trips an unset action', () => {
    const parsed = roundTrip({ kind: 'unset' })
    expect(parsed.action).toEqual({ kind: 'unset' })
    expect(parsed.layer).toBe(1)
    expect(parsed.position).toBe(4)
  })

  it('round-trips a keys (chord) action', () => {
    const action: NizKeyAction = { kind: 'keys', keycodes: [0x04, 0x05, 0x06] }
    const parsed = roundTrip(action)
    expect(parsed.action).toEqual(action)
  })

  it('round-trips an emulate action', () => {
    const action: NizKeyAction = { kind: 'emulate', delayMs: 100, keycodes: [0x14, 0x15] }
    const parsed = roundTrip(action, 2, 5)
    expect(parsed.action).toEqual(action)
    expect(parsed.layer).toBe(2)
    expect(parsed.position).toBe(5)
  })

  it('round-trips a macro with count repeat mode and automatic delay', () => {
    const action: NizKeyAction = {
      kind: 'macro',
      repeatMode: 'count',
      repeatCount: 3,
      recordedDelay: false,
      automaticDelayMs: 50,
      events: [{ keycode: 0x04 }, { keycode: 0x05 }],
    }
    const parsed = roundTrip(action)
    expect(parsed.action).toEqual(action)
  })

  it('round-trips a macro with hold repeat mode', () => {
    const action: NizKeyAction = {
      kind: 'macro',
      repeatMode: 'hold',
      repeatCount: 1,
      recordedDelay: false,
      automaticDelayMs: 0,
      events: [{ keycode: 0x1e }],
    }
    const parsed = roundTrip(action)
    expect(parsed.action).toEqual(action)
  })

  it('round-trips a macro with toggle repeat mode', () => {
    const action: NizKeyAction = {
      kind: 'macro',
      repeatMode: 'toggle',
      repeatCount: 0,
      recordedDelay: false,
      automaticDelayMs: 200,
      events: [{ keycode: 0x07 }, { keycode: 0x08 }, { keycode: 0x09 }],
    }
    const parsed = roundTrip(action)
    expect(parsed.action).toEqual(action)
  })

  it('round-trips a macro with recorded delay events', () => {
    const action: NizKeyAction = {
      kind: 'macro',
      repeatMode: 'count',
      repeatCount: 2,
      recordedDelay: true,
      automaticDelayMs: 0,
      events: [
        { keycode: 0x04, marker: 1, delayMs: 120 },
        { keycode: 0x05, marker: 0, delayMs: 80 },
      ],
    }
    const parsed = roundTrip(action)
    expect(parsed.action).toEqual(action)
  })

  it('round-trips an unknown action with explicit functionType', () => {
    const action: NizKeyAction = { kind: 'unknown', data: [0xaa, 0xbb, 0xcc] }
    const encoded = encodeKeymapRecord(1, 1, action, 0x05)
    expect(encoded[4]).toBe(0x05)
    expect(Array.from(encoded.slice(5, 8))).toEqual([0xaa, 0xbb, 0xcc])
    const parsed = parseKeymapRecord(Array.from(encoded))
    expect(parsed.functionType).toBe(0x05)
    expect(parsed.action.kind).toBe('unknown')
    if (parsed.action.kind === 'unknown') {
      expect(parsed.action.data.slice(0, 3)).toEqual([0xaa, 0xbb, 0xcc])
    }
  })

  it('throws when encoding unknown without functionType', () => {
    expect(() => encodeKeymapRecord(1, 1, { kind: 'unknown', data: [0x01] })).toThrow(
      /functionType is required/,
    )
  })

  it('throws when keys action exceeds capacity', () => {
    const keycodes = Array.from({ length: 59 }, (_, i) => i + 1)
    expect(() => encodeKeymapRecord(1, 1, { kind: 'keys', keycodes })).toThrow(RangeError)
  })

  it('reproduces the exact fixture bytes for a keys record', () => {
    const fixture = [0x00, 0xf0, 0x01, 0x04, 0x00, 0x03, 0x04, 0x05, 0x06]
    const report = encodeKeymapRecord(1, 4, { kind: 'keys', keycodes: [4, 5, 6] })
    expect(Array.from(report.slice(0, fixture.length))).toEqual(fixture)
  })

  it('reproduces the exact fixture bytes for an emulate record', () => {
    const fixture = [0x00, 0xf0, 0x02, 0x05, 0x01, 0x00, 0x64, 0x02, 0x14, 0x15]
    const report = encodeKeymapRecord(2, 5, { kind: 'emulate', delayMs: 100, keycodes: [20, 21] })
    expect(Array.from(report.slice(0, fixture.length))).toEqual(fixture)
  })
})

describe('DRT companion blocks', () => {
  it('exposes the light / trigger / track command set', () => {
    expect(NIZ_COMMAND.LIGHT_READ).toBe(0xe2)
    expect(NIZ_COMMAND.LIGHT_WRITE_BEGIN).toBe(0xe1)
    expect(NIZ_COMMAND.LIGHT_DATA).toBe(0xe0)
    expect(NIZ_COMMAND.LIGHT_END).toBe(0xe6)
    expect(NIZ_COMMAND.TRIGGER_READ).toBe(0xd3)
    expect(NIZ_COMMAND.TRIGGER_WRITE_BEGIN).toBe(0xd2)
    expect(NIZ_COMMAND.TRIGGER_DATA).toBe(0xd4)
    expect(NIZ_COMMAND.TRIGGER_END).toBe(0xd1)
    expect(NIZ_COMMAND.TRACK_READ).toBe(0xe3)
    expect(NIZ_LIGHT_BLOCK_LENGTH).toBe(0xcc)
    expect(NIZ_TRIGGER_BLOCK_LENGTH).toBe(0xcc)
    expect(NIZ_TRACK_BLOCK_LENGTH).toBe(0x110)
  })

  it('encodes request and chunk framing', () => {
    const request = encodeDrtRequest(NIZ_COMMAND.TRIGGER_READ)
    expect(request).toHaveLength(64)
    expect(Array.from(request.slice(0, 3))).toEqual([0x00, 0xd3, 0x00])

    const chunk = encodeDrtDataChunk(NIZ_COMMAND.TRIGGER_DATA, [1, 2, 3])
    expect(chunk).toHaveLength(64)
    expect(Array.from(chunk.slice(0, 6))).toEqual([0x00, 0xd4, 0x03, 0x01, 0x02, 0x03])
    expect(parseDrtDataChunk(Array.from(chunk))).toEqual({
      command: 0xd4,
      data: [1, 2, 3],
    })
  })

  it('rejects oversized chunks and splits full blocks into 61-byte pieces', () => {
    expect(() => encodeDrtDataChunk(
      NIZ_COMMAND.LIGHT_DATA,
      Array.from({ length: NIZ_CHUNK_DATA_CAPACITY + 1 }, () => 1),
    )).toThrow(RangeError)

    const block = Array.from({ length: NIZ_TRIGGER_BLOCK_LENGTH }, (_, i) => i & 0xff)
    const chunks = chunkDrtBlock(block)
    expect(chunks.map((entry) => entry.length)).toEqual([61, 61, 61, 21])
    expect(chunks.flat()).toEqual(block)
  })
})
