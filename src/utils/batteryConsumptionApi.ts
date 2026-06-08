import MKSBInterface from '../sdk/MKSBInterface';
import MKSBInterfaceConfig from '../sdk/MKSBInterfaceConfig';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './msbApi';
import {mapBatteryInfo, type BatteryCycleInfo} from './selftestApi';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

export type BatteryConsumptionState = {
  currentInfo: BatteryCycleInfo;
};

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

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

/** SB 仅 read_battery_information（Selftest 页展示） */
export async function readBatteryConsumption(): Promise<BatteryConsumptionState> {
  await ensureBle();
  const currentRes = await readStep('Read Battery Information Error', () =>
    readPromise(MKSBInterface.read_battery_information as ReadFn),
  );
  return {
    currentInfo: mapBatteryInfo(currentRes),
  };
}

export async function resetBatteryConsumption(): Promise<void> {
  await ensureBle();
  await readStep('Battery Reset Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.batteryResetWithSucBlock(s, f),
    ).then(() => ({})),
  );
}
