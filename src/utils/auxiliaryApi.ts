import MKSBInterface from '../sdk/MKSBInterface';
import MKSBInterfaceConfig from '../sdk/MKSBInterfaceConfig';
import {PositioningStrategy} from '../sdk/MKSBSKDDefines';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './msbApi';
import {
  type AlertAlarmState,
  type AlarmFunctionState,
  type DownlinkState,
  type ManDownState,
  type SosAlarmState,
  clampStrategy,
  validateAlarmFunction,
  validateManDown,
  validateSosAlarm,
  SAVE_VALIDATION_MSG_AUXILIARY,
} from './auxiliaryModel';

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

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

export async function readDownlink(): Promise<DownlinkState> {
  await ensureBle();
  const res = await readStep('Read Positioning Strategy Error', () =>
    readPromise(MKSBInterface.read_downlink_positioning_strategy as ReadFn),
  );
  return {strategy: intField(res, 'strategy')};
}

export async function configDownlink(strategy: number): Promise<void> {
  await ensureBle();
  await readStep('Config Positioning Strategy Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configDownlinkPositioningStrategy(
        clampStrategy(strategy),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

/** 对齐 MKSBManDownDataModel readWithSucBlock */
export async function readManDown(): Promise<ManDownState> {
  await ensureBle();
  const detRes = await readStep('Read Man Down Detection Error', () =>
    readPromise(MKSBInterface.read_man_down_detection as ReadFn),
  );
  const strategyRes = await readStep('Read Man Down Strategy Error', () =>
    readPromise(MKSBInterface.read_man_down_positioning_strategy as ReadFn),
  );
  const timeoutRes = await readStep('Read Detection Timeout Error', () =>
    readPromise(MKSBInterface.read_man_down_detection_timeout as ReadFn),
  );
  const intervalRes = await readStep('Read Detection Interval Error', () =>
    readPromise(MKSBInterface.read_man_down_report_interval as ReadFn),
  );
  return {
    detection: boolField(detRes, 'detection'),
    start: boolField(detRes, 'start'),
    end: boolField(detRes, 'end'),
    strategy: intField(strategyRes, 'strategy'),
    timeout: strField(timeoutRes, 'timeout'),
    interval: strField(intervalRes, 'interval'),
  };
}

/** 对齐 MKSBManDownDataModel configWithSucBlock */
export async function configManDown(state: ManDownState): Promise<void> {
  if (!validateManDown(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AUXILIARY);
  }
  await ensureBle();
  await readStep('Config Man Down Detection Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configManDownDetection(
        state.detection,
        state.start,
        state.end,
        s,
        f,
      ),
    ).then(() => ({})),
  );
  await readStep('Config Man Down Strategy Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configManDownPositioningStrategy(
        clampStrategy(state.strategy),
        s,
        f,
      ),
    ).then(() => ({})),
  );
  await readStep('Config Detection Timeout Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configManDownDetectionTimeout(
        parseInt(state.timeout, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
  await readStep('Config Detection Interval Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configManDownReportInterval(
        parseInt(state.interval, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

export async function readAlarmFunction(): Promise<AlarmFunctionState> {
  await ensureBle();
  const typeRes = await readStep('Read Alarm Type Error', () =>
    readPromise(MKSBInterface.read_alarm_type as ReadFn),
  );
  const exitRes = await readStep('Read Exit Alarm Type Error', () =>
    readPromise(MKSBInterface.read_exit_alarm_type_time as ReadFn),
  );
  return {
    alarmType: intField(typeRes, 'type'),
    exitTime: strField(exitRes, 'time'),
  };
}

export async function configAlarmFunction(
  state: AlarmFunctionState,
): Promise<void> {
  if (!validateAlarmFunction(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AUXILIARY);
  }
  await ensureBle();
  await readStep('Config Alarm Type Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configAlarmType(state.alarmType, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Exit Alarm Type Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configExitAlarmTypeTime(
        parseInt(state.exitTime, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

export async function readAlertAlarm(): Promise<AlertAlarmState> {
  await ensureBle();
  const modeRes = await readStep('Read Trigger Mode Error', () =>
    readPromise(MKSBInterface.read_alert_alarm_trigger_mode as ReadFn),
  );
  const strategyRes = await readStep('Read Positioning Strategy Error', () =>
    readPromise(MKSBInterface.read_alert_alarm_positioning_strategy as ReadFn),
  );
  const notifyRes = await readStep('Read Notify Event Error', () =>
    readPromise(MKSBInterface.read_alert_alarm_notify_status as ReadFn),
  );
  return {
    mode: intField(modeRes, 'mode'),
    strategy: intField(strategyRes, 'strategy'),
    notifyStart: boolField(notifyRes, 'start'),
    notifyEnd: boolField(notifyRes, 'end'),
  };
}

export async function configAlertAlarm(state: AlertAlarmState): Promise<void> {
  await ensureBle();
  await readStep('Config Trigger Mode Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configAlertAlarmTriggerMode(state.mode, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Positioning Strategy Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configAlertAlarmPositioningStrategy(
        clampStrategy(state.strategy) as PositioningStrategy,
        s,
        f,
      ),
    ).then(() => ({})),
  );
  await readStep('Config Notify Event Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configAlertAlarmNotifyEvent(
        state.notifyStart,
        state.notifyEnd,
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

export async function readSosAlarm(): Promise<SosAlarmState> {
  await ensureBle();
  const modeRes = await readStep('Read Trigger Mode Error', () =>
    readPromise(MKSBInterface.read_sos_alarm_trigger_mode as ReadFn),
  );
  const strategyRes = await readStep('Read Positioning Strategy Error', () =>
    readPromise(MKSBInterface.read_sos_alarm_positioning_strategy as ReadFn),
  );
  const intervalRes = await readStep('Read Report Interval Error', () =>
    readPromise(MKSBInterface.read_sos_alarm_report_interval as ReadFn),
  );
  const notifyRes = await readStep('Read Notify Event Error', () =>
    readPromise(MKSBInterface.read_sos_alarm_notify_status as ReadFn),
  );
  return {
    mode: intField(modeRes, 'mode'),
    strategy: intField(strategyRes, 'strategy'),
    reportInterval: strField(intervalRes, 'interval'),
    notifyStart: boolField(notifyRes, 'start'),
    notifyEnd: boolField(notifyRes, 'end'),
  };
}

export async function configSosAlarm(state: SosAlarmState): Promise<void> {
  if (!validateSosAlarm(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AUXILIARY);
  }
  await ensureBle();
  await readStep('Config Trigger Mode Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configSosAlarmTriggerMode(state.mode, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Positioning Strategy Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configSosAlarmPositioningStrategy(
        clampStrategy(state.strategy) as PositioningStrategy,
        s,
        f,
      ),
    ).then(() => ({})),
  );
  await readStep('Config Report Interval Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configSosAlarmReportInterval(
        parseInt(state.reportInterval, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
  await readStep('Config Notify Event Error', () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configSosAlarmNotifyEvent(
        state.notifyStart,
        state.notifyEnd,
        s,
        f,
      ),
    ).then(() => ({})),
  );
}
