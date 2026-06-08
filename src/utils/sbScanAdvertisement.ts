/**
 * LW006-SB 扫描广播解析（对齐 MKSBCentralManager.m parseModelWithRssi）
 *
 * 原生：kCBAdvDataServiceData[AA0D]，必须 14 字节。
 * ble-plx 在 iOS 常把 serviceData 置空，需从 rawScanRecord 解析。
 */
import {Platform} from 'react-native';
import {Device} from 'react-native-ble-plx';
import {PROTOCOL} from '../sdk/MKSBSKDDefines';
import {hexStringFromData} from './BleHexUtils';
import {base64ToBytes, utf8Decode} from './base64';

export const SB_ADV_PAYLOAD_HEX_LEN = PROTOCOL.ADV_PAYLOAD_LEN * 2;

export function getSbScanServiceUuids(): string[] {
  return [...PROTOCOL.SCAN_SERVICE_UUIDS];
}

/** iOS 按 AA0D 过滤（对齐原生 CBUUID AA0D）；Android 全扫 + 解析层过滤 */
export function getSbScanServiceFilter(): string[] | null {
  return Platform.OS === 'ios' ? getSbScanServiceUuids() : null;
}

export function bytesFromServiceDataField(raw: unknown): Uint8Array | null {
  if (typeof raw === 'string') {
    const bytes = base64ToBytes(raw);
    return bytes.length > 0 ? bytes : null;
  }
  if (raw instanceof Uint8Array) {
    return raw.length > 0 ? raw : null;
  }
  if (Array.isArray(raw)) {
    const bytes = Uint8Array.from(raw);
    return bytes.length > 0 ? bytes : null;
  }
  return null;
}

function shortServiceUuid(uuid: string): string {
  const normalized = uuid.replace(/-/g, '').toUpperCase();
  return normalized.length >= 8 ? normalized.substring(4, 8) : normalized;
}

function normalizeSbServiceDataBytes(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length === PROTOCOL.ADV_PAYLOAD_LEN) {
    return bytes;
  }
  if (bytes.length > PROTOCOL.ADV_PAYLOAD_LEN) {
    return bytes.subarray(0, PROTOCOL.ADV_PAYLOAD_LEN);
  }
  return null;
}

function extractFromServiceDataMap(
  serviceData: Record<string, unknown> | null | undefined,
): Uint8Array | null {
  if (!serviceData) {
    return null;
  }
  for (const [uuid, raw] of Object.entries(serviceData)) {
    if (shortServiceUuid(uuid) !== PROTOCOL.ADV_UUID) {
      continue;
    }
    const bytes = bytesFromServiceDataField(raw);
    if (bytes) {
      const normalized = normalizeSbServiceDataBytes(bytes);
      if (normalized) {
        return normalized;
      }
    }
  }
  return null;
}

/** iOS ble-plx：rawScanRecord = base64(JSON)，serviceData 在 JSON 内 */
function extractServiceDataFromIosBlePlxJson(
  rawScanRecord: string,
): Uint8Array | null {
  if (Platform.OS !== 'ios') {
    return null;
  }
  try {
    const jsonText = utf8Decode(base64ToBytes(rawScanRecord));
    const payload = JSON.parse(jsonText) as {
      serviceData?: Record<string, unknown>;
    };
    return extractFromServiceDataMap(payload.serviceData);
  } catch {
    return null;
  }
}

/** Android：rawScanRecord 为二进制 AD，解析 0x16 Service Data (16-bit UUID) */
export function extractServiceDataFromRawScanRecord(
  rawScanRecord: string,
): Uint8Array | null {
  const raw = base64ToBytes(rawScanRecord);
  let offset = 0;
  while (offset < raw.length) {
    const len = raw[offset];
    if (len === 0) {
      break;
    }
    if (offset + 1 + len > raw.length) {
      break;
    }
    const type = raw[offset + 1];
    if (type === 0x16 && len >= 17) {
      const uuidLo = raw[offset + 2];
      const uuidHi = raw[offset + 3];
      const uuid16 = ((uuidHi << 8) | uuidLo)
        .toString(16)
        .padStart(4, '0')
        .toUpperCase();
      if (uuid16 === PROTOCOL.ADV_UUID) {
        const data = raw.subarray(offset + 4, offset + 1 + len);
        const normalized = normalizeSbServiceDataBytes(data);
        if (normalized) {
          return normalized;
        }
      }
    }
    offset += len + 1;
  }
  return null;
}

/** 提取 AA0D Service Data 14 字节，对齐原生 parseModelWithRssi 前置条件 */
export function extractSbServiceDataBytes(device: Device): Uint8Array | null {
  const fromMap = extractFromServiceDataMap(
    device.serviceData as Record<string, unknown> | null | undefined,
  );
  if (fromMap) {
    return fromMap;
  }

  if (Platform.OS === 'ios' && device.rawScanRecord) {
    const fromJson = extractServiceDataFromIosBlePlxJson(device.rawScanRecord);
    if (fromJson) {
      return fromJson;
    }
  }

  if (device.rawScanRecord) {
    const fromRaw = extractServiceDataFromRawScanRecord(device.rawScanRecord);
    if (fromRaw) {
      return fromRaw;
    }
  }

  return null;
}

export function extractSbServiceDataHex(device: Device): string | null {
  const bytes = extractSbServiceDataBytes(device);
  if (!bytes) {
    return null;
  }
  const hex = hexStringFromData(bytes);
  return hex.length === SB_ADV_PAYLOAD_HEX_LEN ? hex : null;
}
