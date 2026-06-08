import MKSBInterface from '../sdk/MKSBInterface';
import MKSBInterfaceConfig from '../sdk/MKSBInterfaceConfig';
import {binaryByHex} from './BleHexUtils';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './msbApi';
import {type SelftestFormState} from './selftestModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

export type BatteryCycleInfo = {
  workTimes: string;
  advCount: string;
  axisWakeupTimes: string;
  blePostionTimes: string;
  wifiPostionTimes: string;
  gpsPostionTimes: string;
  loraSendCount: string;
  loraPowerConsumption: string;
  flashOperationCount: string;
};

export type SelftestState = SelftestFormState;

async function readStep(
  msg: string,
  fn: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await fn();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function intField(res: Record<string, unknown>, key: string): number {
  const v = res[key];
  if (typeof v === 'number') {
    return v;
  }
  const n = parseInt(String(v ?? '0'), 10);
  return Number.isNaN(n) ? 0 : n;
}

export function mapBatteryInfo(res: Record<string, unknown>): BatteryCycleInfo {
  return {
    workTimes: strField(res, 'workTimes'),
    advCount: strField(res, 'advCount'),
    axisWakeupTimes: strField(res, 'axisWakeupTimes'),
    blePostionTimes: strField(res, 'blePostionTimes'),
    wifiPostionTimes: strField(res, 'wifiPostionTimes'),
    gpsPostionTimes: strField(res, 'gpsPostionTimes'),
    loraSendCount: strField(res, 'loraSendCount'),
    loraPowerConsumption: strField(res, 'loraPowerConsumption'),
    flashOperationCount: strField(res, 'flashOperationCount'),
  };
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

/** 对齐 MKSBSelftestModel readDataWithSucBlock */
export async function readSelftest(): Promise<SelftestState> {
  await ensureBle();

  const pcbaRes = await readStep('Read PCBA Status Error', () =>
    readPromise(MKSBInterface.read_pcba_status as ReadFn),
  );
  const selfRes = await readStep('Read Self Test Status Error', () =>
    readPromise(MKSBInterface.read_selftest_status as ReadFn),
  );
  const gpsRes = await readStep('Read GPS Positioning Error', () =>
    readPromise(MKSBInterface.read_gps_positioning as ReadFn),
  );
  const batteryRes = await readStep('Read Battery Datas Error', () =>
    readPromise(MKSBInterface.read_battery_information as ReadFn),
  );
  const motorRes = await readStep('Read Motor State Error', () =>
    readPromise(MKSBInterface.read_motor_state as ReadFn),
  );
  const hwRes = await readStep('Read Hardware Version Error', () =>
    readPromise(MKSBInterface.read_hardware_type as ReadFn),
  );

  const statusHex = strField(selfRes, 'status');
  const binary = binaryByHex(statusHex);
  const gps = binary.length > 7 ? binary.charAt(7) : '0';
  const acceData = binary.length > 6 ? binary.charAt(6) : '0';
  const flash = binary.length > 5 ? binary.charAt(5) : '0';

  return {
    pcbaStatus: strField(pcbaRes, 'status'),
    gps,
    acceData,
    flash,
    gpsPositioning: intField(gpsRes, 'type'),
    batteryInfo: mapBatteryInfo(batteryRes),
    motorState: intField(motorRes, 'state'),
    hwVersion: intField(hwRes, 'type'),
  };
}

export async function configGpsPositioning(type: number): Promise<void> {
  await ensureBle();
  await readStep('Config GPS Positioning Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configGPSPositioning(type, s, f),
    ).then(() => ({})),
  );
}

export async function batteryReset(): Promise<void> {
  await ensureBle();
  await readStep('Battery Reset Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.batteryResetWithSucBlock(s, f),
    ).then(() => ({})),
  );
}

export async function resetMotorState(): Promise<void> {
  await ensureBle();
  await readStep('Reset Motor State Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.resetMotorStateWithSucBlock(s, f),
    ).then(() => ({})),
  );
}

export function selftestStatusDisplay(
  gps: string,
  acceData: string,
  flash: string,
): Record<number, string> {
  const gpsN = parseInt(gps, 10);
  const acceN = parseInt(acceData, 10);
  const flashN = parseInt(flash, 10);
  const out: Record<number, string> = {};
  if (gpsN === 0 && acceN === 0 && flashN === 0) {
    out[0] = '0';
  }
  if (gpsN === 1) {
    out[1] = '1';
  }
  if (acceN === 1) {
    out[2] = '2';
  }
  if (flashN === 1) {
    out[3] = '3';
  }
  return out;
}

export function pcbaStatusDisplay(status: string): Record<number, string> {
  const n = parseInt(status, 10);
  const out: Record<number, string> = {};
  if (n === 0) {
    out[0] = '0';
  } else if (n === 1) {
    out[1] = '1';
  } else if (n === 2) {
    out[2] = '2';
  }
  return out;
}

export function motorStateLabel(state: number): string {
  return state === 0 ? 'Normal' : 'Fault';
}

export function hwVersionLabel(version: number): string {
  return version === 1 ? 'Traditional GPS module Supported' : 'No';
}

export const GPS_POSITIONING_OPTIONS = [
  'Traditional GPS module',
  'LoRa Cloud',
] as const;
