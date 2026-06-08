import MKSBInterface from '../sdk/MKSBInterface';
import MKSBInterfaceConfig from '../sdk/MKSBInterfaceConfig';
import type {IndicatorSettings} from '../sdk/MKSBSKDDataAdopter';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './msbApi';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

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

function boolField(v: unknown): boolean {
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

function mapIndicatorSettings(
  raw: Record<string, unknown>,
): IndicatorSettings {
  const s =
    raw.indicatorSettings && typeof raw.indicatorSettings === 'object'
      ? (raw.indicatorSettings as Record<string, unknown>)
      : raw;
  return {
    deviceState: boolField(s.deviceState),
    lowPower: boolField(s.lowPower),
    charging: boolField(s.charging),
    fullCharge: boolField(s.fullCharge),
    bluetoothConnection: boolField(s.bluetoothConnection),
    networkCheck: boolField(s.networkCheck),
    inFix: boolField(s.inFix),
    fixSuccessful: boolField(s.fixSuccessful),
    failToFix: boolField(s.failToFix),
  };
}

export async function readIndicatorSettings(): Promise<IndicatorSettings> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  const res = await readStep('Read Indicator Settings Error', () =>
    readPromise(MKSBInterface.read_indicator_settings as ReadFn),
  );
  return mapIndicatorSettings(res);
}

export async function configIndicatorSettings(
  settings: IndicatorSettings,
): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  await readStep('Config Indicator Settings Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configIndicatorSettings(settings, s, f),
    ).then(() => ({})),
  );
}
