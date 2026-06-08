import {DeviceMode, PositioningStrategy} from '../sdk/MKSBSKDDefines';

/** iOS Device Mode 选择器顺序：Standby, Periodic, Timing, Motion */
export const DEVICE_MODE_OPTIONS = [
  'Standby Mode',
  'Periodic Mode',
  'Timing Mode',
  'Motion Mode',
] as const;

export const POSITIONING_STRATEGY_OPTIONS = [
  'WIFI',
  'BLE',
  'GPS',
  'WIFI+GPS',
  'BLE+GPS',
  'WIFI+BLE',
  'WIFI+BLE+GPS',
  'BLE*GPS',
] as const;

export const POSITIONING_STRATEGY_IN_TRIP_OPTIONS = [
  ...POSITIONING_STRATEGY_OPTIONS,
] as const;

export function positioningStrategyLabel(index: number): string {
  return POSITIONING_STRATEGY_OPTIONS[index] ?? POSITIONING_STRATEGY_OPTIONS[0];
}

export function positioningStrategyInTripLabel(index: number): string {
  return (
    POSITIONING_STRATEGY_IN_TRIP_OPTIONS[index] ??
    POSITIONING_STRATEGY_IN_TRIP_OPTIONS[0]
  );
}

export function deviceModeFromPickerIndex(index: number): DeviceMode {
  return index as DeviceMode;
}

export function pickerIndexFromDeviceMode(mode: number): number {
  if (mode < 0 || mode > DeviceMode.Motion) {
    return 0;
  }
  return mode;
}

export type TimingTimePoint = {hour: number; minuteGear: number};

export type MotionModeState = {
  fixOnStart: boolean;
  numberOfFixOnStart: string;
  posStrategyOnStart: number;
  fixInTrip: boolean;
  reportIntervalInTrip: string;
  posStrategyInTrip: number;
  fixOnEnd: boolean;
  tripEndTimeout: string;
  numberOfFixOnEnd: string;
  reportIntervalOnEnd: string;
  posStrategyOnEnd: number;
  fixOnStationary: boolean;
  reportIntervalOnStationary: string;
  posStrategyOnStationary: number;
  notifyEventOnStart: boolean;
  notifyEventInTrip: boolean;
  notifyEventOnEnd: boolean;
};

export const DEFAULT_MOTION_MODE: MotionModeState = {
  fixOnStart: false,
  numberOfFixOnStart: '1',
  posStrategyOnStart: PositioningStrategy.BLE,
  fixInTrip: false,
  reportIntervalInTrip: '60',
  posStrategyInTrip: PositioningStrategy.BLE,
  fixOnEnd: false,
  tripEndTimeout: '30',
  numberOfFixOnEnd: '1',
  reportIntervalOnEnd: '60',
  posStrategyOnEnd: PositioningStrategy.BLE,
  fixOnStationary: false,
  reportIntervalOnStationary: '60',
  posStrategyOnStationary: PositioningStrategy.BLE,
  notifyEventOnStart: false,
  notifyEventInTrip: false,
  notifyEventOnEnd: false,
};

export const SAVE_VALIDATION_MSG =
  'Opps！Save failed. Please check the input characters and try again.';

export function validatePeriodicInterval(interval: string): boolean {
  const n = parseInt(interval, 10);
  return !!interval && !Number.isNaN(n) && n >= 1 && n <= 14400;
}

export function validateMotionMode(s: MotionModeState): boolean {
  const nStart = parseInt(s.numberOfFixOnStart, 10);
  const nTrip = parseInt(s.reportIntervalInTrip, 10);
  const nTimeout = parseInt(s.tripEndTimeout, 10);
  const nEndNum = parseInt(s.numberOfFixOnEnd, 10);
  const nEnd = parseInt(s.reportIntervalOnEnd, 10);
  const nStat = parseInt(s.reportIntervalOnStationary, 10);
  if (!s.numberOfFixOnStart || nStart < 1 || nStart > 10) {
    return false;
  }
  if (!s.reportIntervalInTrip || nTrip < 10 || nTrip > 86400) {
    return false;
  }
  if (!s.tripEndTimeout || nTimeout < 1 || nTimeout > 180) {
    return false;
  }
  if (!s.numberOfFixOnEnd || nEndNum < 1 || nEndNum > 10) {
    return false;
  }
  if (!s.reportIntervalOnEnd || nEnd < 10 || nEnd > 300) {
    return false;
  }
  if (!s.reportIntervalOnStationary || nStat < 1 || nStat > 14400) {
    return false;
  }
  return true;
}

/** Timing Mode：0–23 时 */
export const HOUR_OPTIONS = Array.from({length: 24}, (_, i) =>
  i < 10 ? `0${i}` : String(i),
);

/** 对齐 iOS minuteGear：0→00, 1→15, 2→30, 3→45 */
export const MINUTE_OPTIONS = ['00', '15', '30', '45'] as const;
