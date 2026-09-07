import type {
  KeymapCapture,
  KeymapWriteProgress,
  NizDeviceInfo,
  ReadProgress,
} from '../domain/types'

export type DeviceConnectionMode = 'known' | 'compatibility'

export interface HidReport {
  reportId: number
  bytes: number[]
}

export type HidReportListener = (report: HidReport) => void

export interface HidTransport {
  readonly supported: boolean
  readonly connected: boolean
  connect(mode?: DeviceConnectionMode): Promise<NizDeviceInfo>
  disconnect(): Promise<void>
  send(bytes: Uint8Array<ArrayBuffer>): Promise<void>
  subscribe(listener: HidReportListener): () => void
}

export interface NizDeviceReader {
  connect(mode?: DeviceConnectionMode): Promise<NizDeviceInfo>
  disconnect(): Promise<void>
  readVersion(): Promise<string>
  readKeymap(onProgress?: (progress: ReadProgress) => void): Promise<KeymapCapture>
  /** 0xCC-byte light block: request 0xE2, data 0xE0 chunks, end 0xE6. */
  readLightBlock(): Promise<number[]>
  /** 0xCC-byte trigger block: request 0xD3, data 0xD4 chunks, end 0xD1. */
  readTriggerBlock(): Promise<number[]>
  /** 0x110-byte track block: request 0xE3, data 0xE3 chunks, end 0xE6. */
  readTrackBlock(): Promise<number[]>
}

export interface NizDeviceWriter {
  writeKeymap(
    capture: KeymapCapture,
    onProgress?: (progress: KeymapWriteProgress) => void,
  ): Promise<void>
}
