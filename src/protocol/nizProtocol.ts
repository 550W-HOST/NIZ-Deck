import type {
  KeymapRecord,
  KeymapSummary,
  NizKeyAction,
} from '../domain/types'

export const NIZ_COMMAND = Object.freeze({
  KEY_DATA: 0xf0,
  WRITE_KEYMAP: 0xf1,
  READ_KEYMAP: 0xf2,
  DATA_END: 0xf6,
  VERSION: 0xf9,
  // 68 Pro family companion blocks (light / trigger / track):
  //   light: read 0xE2, write-begin 0xE1, data 0xE0, end 0xE6.
  LIGHT_DATA: 0xe0,
  LIGHT_WRITE_BEGIN: 0xe1,
  LIGHT_READ: 0xe2,
  LIGHT_END: 0xe6,
  //   trigger: read 0xD3, write-begin 0xD2, data 0xD4, end 0xD1.
  TRIGGER_END: 0xd1,
  TRIGGER_WRITE_BEGIN: 0xd2,
  TRIGGER_READ: 0xd3,
  TRIGGER_DATA: 0xd4,
  //   track: read 0xE3, data 0xE3, end 0xE6.
  TRACK_READ: 0xe3,
})

export const NIZ_REPORT_LENGTH = 64

export function packetType(bytes: ArrayLike<number>): number {
  if (bytes.length < 2) throw new RangeError('NIZ report is shorter than 2 bytes')
  return bytes[1]
}

export function encodeCommand(
  command: number,
  data: readonly number[] = [],
): Uint8Array<ArrayBuffer> {
  if (data.length > NIZ_REPORT_LENGTH - 2) {
    throw new RangeError('NIZ command data cannot exceed 62 bytes')
  }

  const report = new Uint8Array(NIZ_REPORT_LENGTH)
  report[0] = (command >> 8) & 0xff
  report[1] = command & 0xff
  report.set(data, 2)
  return report
}

export function decodeVersion(bytes: readonly number[]): string {
  if (packetType(bytes) !== NIZ_COMMAND.VERSION) {
    throw new Error('Expected a NIZ version report')
  }

  const payload = bytes.slice(2)
  const terminator = payload.indexOf(0)
  const textBytes = terminator === -1 ? payload : payload.slice(0, terminator)
  return new TextDecoder().decode(new Uint8Array(textBytes))
}

function boundedSlice(
  bytes: readonly number[],
  start: number,
  length: number,
): number[] {
  return bytes.slice(start, Math.min(start + length, bytes.length))
}

function parseMacroAction(
  bytes: readonly number[],
  functionType: number,
): NizKeyAction {
  const repeatMode = (['count', 'hold', 'toggle'] as const)[functionType - 2]
  if (!repeatMode) return { kind: 'unknown', data: bytes.slice(5) }

  const repeatCount = bytes[5] ?? 0
  const recordedDelay = (bytes[6] ?? 0) !== 0
  const automaticDelayMs = ((bytes[7] ?? 0) << 8) | (bytes[8] ?? 0)
  const dataSize = bytes[10] ?? 0
  const data = boundedSlice(bytes, 11, dataSize)

  if (recordedDelay) {
    const events = Array.from({ length: Math.floor(data.length / 4) }, (_, index) => {
      const offset = index * 4
      return {
        keycode: data[offset] ?? 0,
        marker: data[offset + 1] ?? 0,
        delayMs: ((data[offset + 2] ?? 0) << 8) | (data[offset + 3] ?? 0),
      }
    })
    return {
      kind: 'macro',
      repeatMode,
      repeatCount,
      recordedDelay,
      automaticDelayMs,
      events,
    }
  }

  return {
    kind: 'macro',
    repeatMode,
    repeatCount,
    recordedDelay,
    automaticDelayMs,
    events: data.map((keycode) => ({ keycode })),
  }
}

export function parseKeymapRecord(bytes: readonly number[]): KeymapRecord {
  if (packetType(bytes) !== NIZ_COMMAND.KEY_DATA) {
    throw new Error('Expected a NIZ key data report')
  }

  const layer = bytes[2] ?? 0
  const position = bytes[3] ?? 0
  const functionType = bytes[4] ?? 0
  let action: NizKeyAction

  if (functionType === 0x00) {
    const dataSize = bytes[5] ?? 0
    action = dataSize === 0
      ? { kind: 'unset' }
      : { kind: 'keys', keycodes: boundedSlice(bytes, 6, dataSize) }
  } else if (functionType === 0x01) {
    const delayMs = ((bytes[5] ?? 0) << 8) | (bytes[6] ?? 0)
    const dataSize = bytes[7] ?? 0
    action = {
      kind: 'emulate',
      delayMs,
      keycodes: boundedSlice(bytes, 8, dataSize),
    }
  } else if (functionType >= 0x02 && functionType <= 0x04) {
    action = parseMacroAction(bytes, functionType)
  } else {
    action = { kind: 'unknown', data: bytes.slice(5) }
  }

  return {
    layer,
    position,
    functionType,
    action,
    raw: Array.from(bytes),
  }
}

export function encodeKeymapRecord(
  layer: number,
  position: number,
  action: NizKeyAction,
  functionType?: number,
): Uint8Array<ArrayBuffer> {
  const report = new Uint8Array(NIZ_REPORT_LENGTH)
  report[1] = NIZ_COMMAND.KEY_DATA
  report[2] = layer
  report[3] = position

  switch (action.kind) {
    case 'unset':
      report[4] = 0x00
      report[5] = 0
      break
    case 'keys': {
      if (action.keycodes.length > NIZ_REPORT_LENGTH - 6) {
        throw new RangeError('Too many keycodes for a keys action')
      }
      report[4] = 0x00
      report[5] = action.keycodes.length
      report.set(action.keycodes, 6)
      break
    }
    case 'emulate': {
      if (action.keycodes.length > NIZ_REPORT_LENGTH - 8) {
        throw new RangeError('Too many keycodes for an emulate action')
      }
      report[4] = 0x01
      report[5] = (action.delayMs >> 8) & 0xff
      report[6] = action.delayMs & 0xff
      report[7] = action.keycodes.length
      report.set(action.keycodes, 8)
      break
    }
    case 'macro': {
      const modeIndex = (['count', 'hold', 'toggle'] as const).indexOf(action.repeatMode)
      report[4] = 0x02 + modeIndex
      report[5] = action.repeatCount
      report[6] = action.recordedDelay ? 1 : 0
      report[7] = (action.automaticDelayMs >> 8) & 0xff
      report[8] = action.automaticDelayMs & 0xff
      if (action.recordedDelay) {
        const data: number[] = []
        for (const event of action.events) {
          data.push(
            event.keycode,
            event.marker ?? 0,
            ((event.delayMs ?? 0) >> 8) & 0xff,
            (event.delayMs ?? 0) & 0xff,
          )
        }
        if (data.length > NIZ_REPORT_LENGTH - 11) {
          throw new RangeError('Too many events for a recorded-delay macro')
        }
        report[10] = data.length
        report.set(data, 11)
      } else {
        if (action.events.length > NIZ_REPORT_LENGTH - 11) {
          throw new RangeError('Too many events for a macro')
        }
        report[10] = action.events.length
        report.set(action.events.map((e) => e.keycode), 11)
      }
      break
    }
    case 'unknown': {
      if (functionType === undefined) {
        throw new Error('functionType is required to encode an unknown action')
      }
      if (action.data.length > NIZ_REPORT_LENGTH - 5) {
        throw new RangeError('Unknown action data exceeds report capacity')
      }
      report[4] = functionType
      report.set(action.data, 5)
      break
    }
  }

  return report
}

export function summarizeKeymap(records: readonly KeymapRecord[]): KeymapSummary {
  const byLayer: Record<number, number> = {}
  const byAction: KeymapSummary['byAction'] = {
    unset: 0,
    keys: 0,
    emulate: 0,
    macro: 0,
    unknown: 0,
  }
  let configuredRecords = 0
  let maxPosition = 0

  for (const record of records) {
    byLayer[record.layer] = (byLayer[record.layer] ?? 0) + 1
    byAction[record.action.kind] += 1
    maxPosition = Math.max(maxPosition, record.position)
    if (record.action.kind !== 'unset') configuredRecords += 1
  }

  return {
    recordCount: records.length,
    configuredRecords,
    maxPosition,
    byLayer,
    byAction,
  }
}

// ---------------------------------------------------------------------------
// 68 Pro family companion blocks (light / trigger / track).
//
// Each WebHID report is 64 bytes with the command at byte 1.
// Chunked D/E-series reports carry a length at byte 2:
//   [0]=0x00, [1]=command, [2]=data length, [3..]=data (<=61 bytes).
// Block sizes: light 0xCC bytes, trigger 0xCC bytes,
// track/calibration 0x110 bytes.
// ---------------------------------------------------------------------------

export const NIZ_LIGHT_BLOCK_LENGTH = 0xcc
export const NIZ_TRIGGER_BLOCK_LENGTH = 0xcc
export const NIZ_TRACK_BLOCK_LENGTH = 0x110
export const NIZ_CHUNK_DATA_CAPACITY = 0x3d

export interface NizDataChunk {
  command: number
  data: number[]
}

export function encodeDrtRequest(command: number): Uint8Array<ArrayBuffer> {
  return encodeCommand(command)
}

export function encodeDrtDataChunk(
  command: number,
  chunk: readonly number[],
): Uint8Array<ArrayBuffer> {
  if (chunk.length > NIZ_CHUNK_DATA_CAPACITY) {
    throw new RangeError('DRT data chunk exceeds 61 bytes')
  }
  const report = new Uint8Array(NIZ_REPORT_LENGTH)
  report[1] = command & 0xff
  report[2] = chunk.length
  report.set(chunk, 3)
  return report
}

export function parseDrtDataChunk(bytes: readonly number[]): NizDataChunk {
  if (bytes.length < 3) throw new RangeError('DRT chunk report is too short')
  const command = bytes[1] ?? 0
  const length = bytes[2] ?? 0
  if (length > NIZ_CHUNK_DATA_CAPACITY) {
    throw new RangeError('DRT chunk length exceeds 61 bytes')
  }
  return { command, data: bytes.slice(3, 3 + length) }
}

export function chunkDrtBlock(
  block: readonly number[],
): number[][] {
  const chunks: number[][] = []
  for (let offset = 0; offset < block.length; offset += NIZ_CHUNK_DATA_CAPACITY) {
    chunks.push(block.slice(offset, offset + NIZ_CHUNK_DATA_CAPACITY))
  }
  return chunks
}

export function isDrtEndReport(bytes: readonly number[], command: number): boolean {
  return packetType(bytes) === command
}
