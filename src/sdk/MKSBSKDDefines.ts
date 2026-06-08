/**
 * MKSBSDKNormalDefines — enums and types (LW006 / MKLoRaWAN-SB)
 */

export enum CentralConnectStatus {
  Unknown = 0,
  Connecting,
  Connected,
  ConnectedFailed,
  Disconnect,
}

export enum CentralManagerStatus {
  Unable = 0,
  Enable,
}

export enum DeviceMode {
  Standby = 0,
  Timing,
  Periodic,
  Motion,
}

export enum PositioningStrategy {
  WIFI = 0,
  BLE,
  GPS,
  WIFI_GPS,
  BLE_GPS,
  WIFI_BLE,
  WIFI_BLE_GPS,
  BLE_MUL_GPS,
}

/** 与 iOS mk_sb_loraWanRegion 一致 */
export enum LoRaWanRegion {
  AS923 = 0,
  AU915,
  EU868,
  KR920,
  IN865,
  US915,
  RU864,
  AS923_1,
  AS923_2,
  AS923_3,
  AS923_4,
}

export enum TxPower {
  Neg40dBm = 0,
  Neg20dBm,
  Neg16dBm,
  Neg12dBm,
  Neg8dBm,
  Neg4dBm,
  dBm0,
  dBm2,
  dBm3,
  dBm4,
  dBm5,
  dBm6,
  dBm7,
  dBm8,
}

export enum BluetoothFixMechanism {
  TimePriority = 0,
  RssiPriority,
}

/** 对齐 mk_sb_PHYMode */
export enum PHYMode {
  BLE4 = 0,
  BLE5,
  BLE4AndBLE5,
  CodedBLE5,
}

export enum LoRaWanModem {
  ABP = 0,
  OTAA = 1,
}

export enum FilterByOther {
  A = 0,
  AB,
  AOrB,
  ABC,
  ABOrC,
  AOrBOrC,
}

/** LW006 protocol constants (LW006协议文档_v1.0.7) */
export const PROTOCOL = {
  HEAD_SINGLE: 0xed,
  HEAD_PACKET: 0xee,
  FLAG_READ: 0x00,
  FLAG_WRITE: 0x01,
  FLAG_NOTIFY: 0x02,
  MAX_DATA_LEN_IOS: 178,
  MAX_DATA_LEN: 240,
  SERVICE_CUSTOM: 'AA00',
  CHAR_PASSWORD: 'AA00',
  CHAR_DISCONNECT: 'AA01',
  CHAR_CUSTOM: 'AA02',
  CHAR_DEFAULT: 'AA03',
  CHAR_STORAGE: 'AA04',
  CHAR_LOG: 'AA05',
  CHAR_PRODUCTION: 'AA06',
  DIS_SERVICE: '180A',
  /** 广播 Service Data UUID（LW006 = 0xAA0D） */
  ADV_UUID: 'AA0D',
  SCAN_SERVICE_UUIDS: ['AA0D'] as const,
  ADV_PAYLOAD_LEN: 14,
  DEFAULT_PASSWORD: 'Moko4321',
  SUPER_PASSWORD: 'MOKOMOKO',
} as const;

/** 对齐 MKSBCentralManager.m parseModelWithRssi */
export interface ScannedDeviceModel {
  id: string;
  rssi: number;
  deviceName: string;
  deviceType: string;
  hardModule: boolean;
  txPower: number;
  battery: string;
  voltage: string;
  needPassword: boolean;
  workMode: string;
  connectable: boolean;
  macAddress: string;
}
