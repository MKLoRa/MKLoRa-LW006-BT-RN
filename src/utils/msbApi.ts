import MKSBInterface from '../sdk/MKSBInterface';
import MKSBInterfaceConfig from '../sdk/MKSBInterfaceConfig';
import MKSBCentralManager from '../sdk/MKSBCentralManager';
import {parseFilterAdvNameList} from '../sdk/MKSBSKDDataAdopter';
import {BluetoothFixMechanism, LoRaWanModem, PHYMode} from '../sdk/MKSBSKDDefines';
import {
  type BleFixState,
  SAVE_VALIDATION_MSG_BLE,
  validateBleFix,
} from './bleFixModel';
import {
  type GpsFixState,
  type OutdoorFixState,
  SAVE_VALIDATION_MSG_GPS,
  SAVE_VALIDATION_MSG_OUTDOOR,
  validateGpsFix,
  validateOutdoorFix,
} from './gpsFixModel';
import {
  type WifiFixState,
  SAVE_VALIDATION_MSG_WIFI,
  validateWifiFix,
} from './wifiFixModel';
import {
  type LrGpsFixState,
  SAVE_VALIDATION_MSG_LR_GPS,
  validateLrGpsFix,
} from './lrGpsFixModel';
import {
  type FilterByListState,
  SAVE_VALIDATION_MSG_FILTER,
  formatHexList,
  validateAdvNameList,
  validateMacList,
} from './filterByListModel';
import {
  type ConnectionSettingsState,
  DEFAULT_CONNECTION_SETTINGS,
  SAVE_VALIDATION_MSG,
  exchangeRegionFromDevice,
  deviceModemToUiModel,
  uiRegionToLoRaWanRegion,
  showCHSection,
  showDutySection,
  showJoinSection,
  uiModemToDeviceModem,
  validateConnectionSettings,
} from './connectionSettingsModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

type ConfigFn = (suc?: () => void, failed?: (e: Error) => void) => void;

/** 全局串行 BLE 队列，避免多 Tab / 并发导致应答错位、超时 */
let bleReadChain: Promise<unknown> = Promise.resolve();

function enqueueBleRead<T>(fn: () => Promise<T>): Promise<T> {
  const run = () => bleReadChain.then(fn, fn);
  const result = run();
  bleReadChain = result.catch(() => undefined);
  return result;
}

export function readPromise(fn: ReadFn): Promise<Record<string, unknown>> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          data => {
            const payload = data as {result?: Record<string, unknown>} | undefined;
            if (payload?.result != null) {
              resolve(payload.result);
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

export function configPromise(fn: ConfigFn): Promise<void> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          () => resolve(),
          err => reject(err),
        );
      }),
  );
}

/** 等待全局 BLE Promise 队列空闲（例如 LoRa App 页 0540 读完后，再进 Message Type） */
export async function waitForBleIdle(): Promise<void> {
  await bleReadChain;
}

export async function waitForBleReady(timeoutMs = 5000): Promise<boolean> {
  const central = MKSBCentralManager.shared();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (central.isReadyToCommunicate()) {
      return true;
    }
    await new Promise<void>(r => setTimeout(r, 80));
  }
  return central.isReadyToCommunicate();
}

export const msbRead = {
  lorawanModem: () => readPromise(MKSBInterface.read_lorawan_modem as ReadFn),
  lorawanRegion: () => readPromise(MKSBInterface.read_lorawan_region as ReadFn),
  lorawanNetworkStatus: () =>
    readPromise(MKSBInterface.read_lorawan_network_status as ReadFn),
  offlineFixStatus: () =>
    readPromise(MKSBInterface.read_offline_fix_status as ReadFn),
  heartbeatInterval: () =>
    readPromise(MKSBInterface.read_heartbeat_interval as ReadFn),
  offByButton: () => readPromise(MKSBInterface.read_off_by_button as ReadFn),
  shutdownPayloadStatus: () =>
    readPromise(MKSBInterface.read_shutdown_payload_status as ReadFn),
  timeZone: () => readPromise(MKSBInterface.read_time_zone as ReadFn),
  lowPowerPayloadStatus: () =>
    readPromise(MKSBInterface.read_low_power_payload_status as ReadFn),
  lowPowerPrompt: () => readPromise(MKSBInterface.read_low_power_prompt as ReadFn),
  lorawanDevTimeSyncInterval: () =>
    readPromise(MKSBInterface.read_lorawan_time_sync_interval as ReadFn),
  lorawanNetworkCheckInterval: () =>
    readPromise(MKSBInterface.read_lorawan_network_check_interval as ReadFn),
  deviceInfoPayloadData: () =>
    readPromise(MKSBInterface.read_device_info_payload_data as ReadFn),
  heartbeatPayloadData: () =>
    readPromise(MKSBInterface.read_heartbeat_payload_data as ReadFn),
  positioningPayloadData: () =>
    readPromise(MKSBInterface.read_positioning_payload_data as ReadFn),
  lowPowerPayloadData: () =>
    readPromise(MKSBInterface.read_low_power_payload_data as ReadFn),
  eventPayloadData: () =>
    readPromise(MKSBInterface.read_event_payload_data as ReadFn),
  gpsLimitPayloadData: () =>
    readPromise(MKSBInterface.read_gps_limit_payload_data as ReadFn),
  lorawanDEVEUI: () => readPromise(MKSBInterface.read_lorawan_deveui as ReadFn),
  lorawanAPPEUI: () => readPromise(MKSBInterface.read_lorawan_appeui as ReadFn),
  lorawanAPPKEY: () => readPromise(MKSBInterface.read_lorawan_appkey as ReadFn),
  lorawanDEVADDR: () =>
    readPromise(MKSBInterface.read_lorawan_devaddr as ReadFn),
  lorawanAPPSKEY: () =>
    readPromise(MKSBInterface.read_lorawan_appskey as ReadFn),
  lorawanNWKSKEY: () =>
    readPromise(MKSBInterface.read_lorawan_nwkskey as ReadFn),
  lorawanCH: () => readPromise(MKSBInterface.read_lorawan_ch as ReadFn),
  lorawanDR: () => readPromise(MKSBInterface.read_lorawan_dr as ReadFn),
  lorawanUplinkStrategy: () =>
    readPromise(MKSBInterface.read_lorawan_uplink_strategy as ReadFn),
  lorawanDutyCycleStatus: () =>
    readPromise(MKSBInterface.read_lorawan_duty_cycle_status as ReadFn),
  lorawanADRACKLimit: () =>
    readPromise(MKSBInterface.read_lorawan_adrack_limit as ReadFn),
  lorawanADRACKDelay: () =>
    readPromise(MKSBInterface.read_lorawan_adrack_delay as ReadFn),
  blePositioningTimeout: () =>
    readPromise(MKSBInterface.read_ble_positioning_timeout as ReadFn),
  blePositioningNumberOfMac: () =>
    readPromise(MKSBInterface.read_ble_positioning_number_of_mac as ReadFn),
  bluetoothFixMechanism: () =>
    readPromise(MKSBInterface.read_bluetooth_fix_mechanism as ReadFn),
  rssiFilterValue: () =>
    readPromise(MKSBInterface.read_rssi_filter_value as ReadFn),
  scanningPhyType: () =>
    readPromise(MKSBInterface.read_scanning_phy_type as ReadFn),
  filterRelationship: () =>
    readPromise(MKSBInterface.read_filter_relationship as ReadFn),
  lcPositioningTimeout: () =>
    readPromise(MKSBInterface.read_lc_positioning_timeout as ReadFn),
  lcPDOP: () => readPromise(MKSBInterface.read_lcpdop as ReadFn),
  lcGpsExtremeMode: () =>
    readPromise(MKSBInterface.read_lc_gps_extrme_mode_status as ReadFn),
  wifiPositioningTimeout: () =>
    readPromise(MKSBInterface.read_wifi_positioning_timeout as ReadFn),
  wifiNumberOfBSSID: () =>
    readPromise(MKSBInterface.read_wifi_number_of_bssid as ReadFn),
  wifiDataType: () => readPromise(MKSBInterface.read_wifi_data_type as ReadFn),
  wifiFixMechanism: () =>
    readPromise(MKSBInterface.read_wifi_fix_mechanism as ReadFn),
  lrPositioningTimeout: () =>
    readPromise(MKSBInterface.read_lr_positioning_timeout as ReadFn),
  lrSatelliteThreshold: () =>
    readPromise(MKSBInterface.read_lr_statellite_threshold as ReadFn),
  lrGpsDataType: () =>
    readPromise(MKSBInterface.read_lrgps_data_type as ReadFn),
  lrPositioningSystem: () =>
    readPromise(MKSBInterface.read_lr_positioning_system as ReadFn),
  lrAutonomousAiding: () =>
    readPromise(MKSBInterface.read_lr_autonomous_aiding as ReadFn),
  lrLatitudeLongitude: () =>
    readPromise(MKSBInterface.read_lr_latitude_longitude as ReadFn),
  lrNotifyOnEphemeris: () =>
    readPromise(MKSBInterface.read_lr_notify_on_ephemeris_status as ReadFn),
  outdoorBLEReportInterval: () =>
    readPromise(MKSBInterface.read_outdoor_ble_report_interval as ReadFn),
  outdoorGPSReportInterval: () =>
    readPromise(MKSBInterface.read_outdoor_gps_report_interval as ReadFn),
  filterByMacPreciseMatch: () =>
    readPromise(MKSBInterface.read_filter_by_mac_precise_match as ReadFn),
  filterByMacReverseFilter: () =>
    readPromise(MKSBInterface.read_filter_by_mac_reverse_filter as ReadFn),
  filterMACAddressList: () =>
    readPromise(MKSBInterface.read_filter_mac_address_list as ReadFn),
  filterByAdvNamePreciseMatch: () =>
    readPromise(MKSBInterface.read_filter_by_adv_name_precise_match as ReadFn),
  filterByAdvNameReverseFilter: () =>
    readPromise(MKSBInterface.read_filter_by_adv_name_reverse_filter as ReadFn),
};

export const msbConfig = {
  offlineFix: (isOn: boolean) =>
    configPromise((s, f) => MKSBInterfaceConfig.configOfflineFix(isOn, s, f)),
  heartbeatInterval: (interval: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configHeartbeatInterval(interval, s, f),
    ),
  timeZone: (timeZone: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configTimeZone(timeZone, s, f),
    ),
  lowPowerPayloadStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLowPowerPayloadStatus(isOn, s, f),
    ),
  lowPowerPrompt: (prompt: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLowPowerPrompt(prompt, s, f),
    ),
  factoryReset: () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.factoryResetWithSucBlock(s, f),
    ),
  lorawanDevTimeSyncInterval: (interval: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configTimeSyncInterval(interval, s, f),
    ),
  lorawanNetworkCheckInterval: (interval: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLorawanNetworkCheckInterval(interval, s, f),
    ),
  eventPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configEventPayloadWithMessageType(type, times, s, f),
    ),
  deviceInfoPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configDeviceInfoPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  heartbeatPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configHeartbeatPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  lowPowerPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLowPowerPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  positioningPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configPositioningPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  gpsLimitPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configGPSLimitPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  modem: (modem: LoRaWanModem) =>
    configPromise((s, f) => MKSBInterfaceConfig.configModem(modem, s, f)),
  region: (uiIndex: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configRegion(
        uiRegionToLoRaWanRegion(uiIndex),
        s,
        f,
      ),
    ),
  blePositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configBlePositioningTimeout(timeout, s, f),
    ),
  blePositioningNumberOfMac: (number: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configBlePositioningNumberOfMac(number, s, f),
    ),
  bluetoothFixMechanism: (priority: BluetoothFixMechanism) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configBluetoothFixMechanism(priority, s, f),
    ),
  rssiFilterValue: (rssi: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configRssiFilterValue(rssi, s, f),
    ),
  scanningPhyType: (phy: PHYMode) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configScanningPHYType(phy, s, f),
    ),
  filterRelationship: (relationship: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configFilterRelationship(relationship, s, f),
    ),
  lcPositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLCPositioningTimeout(timeout, s, f),
    ),
  lcPDOP: (pdop: number) =>
    configPromise((s, f) => MKSBInterfaceConfig.configLCPDOP(pdop, s, f)),
  lcGpsExtremeMode: (isOn: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLCGpsExtrmeModeStatus(isOn, s, f),
    ),
  wifiDataType: (dataType: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configWifiDataType(dataType, s, f),
    ),
  wifiFixMechanism: (mechanism: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configWifiFixMechanism(mechanism, s, f),
    ),
  wifiPositioningTimeout: (interval: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configWifiPositioningTimeout(interval, s, f),
    ),
  wifiNumberOfBSSID: (number: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configWifiNumberOfBSSID(number, s, f),
    ),
  lrPositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLRPositioningTimeout(timeout, s, f),
    ),
  lrSatelliteThreshold: (threshold: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLRStatelliteThreshold(threshold, s, f),
    ),
  lrGpsDataType: (dataType: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLRGPSDataType(dataType, s, f),
    ),
  lrPositioningSystem: (system: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLRPositioningSystem(system, s, f),
    ),
  lrAutonomousAiding: (aiding: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLRAutonomousAiding(aiding, s, f),
    ),
  lrLatitudeLongitude: (latitude: number, longitude: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLRLatitudeLongitude(latitude, longitude, s, f),
    ),
  lrNotifyOnEphemeris: (start: boolean, end: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLRNotifyOnEphemerisStatus(start, end, s, f),
    ),
  outdoorBLEReportInterval: (interval: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configOutdoorBLEReportInterval(interval, s, f),
    ),
  outdoorGPSReportInterval: (interval: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configOutdoorGPSReportInterval(interval, s, f),
    ),
  filterByMacPreciseMatch: (isOn: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configFilterByMacPreciseMatch(isOn, s, f),
    ),
  filterByMacReverseFilter: (isOn: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configFilterByMacReverseFilter(isOn, s, f),
    ),
  filterMACAddressList: (macList: string[]) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configFilterMACAddressList(macList, s, f),
    ),
  filterByAdvNamePreciseMatch: (isOn: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configFilterByAdvNamePreciseMatch(isOn, s, f),
    ),
  filterByAdvNameReverseFilter: (isOn: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configFilterByAdvNameReverseFilter(isOn, s, f),
    ),
  filterAdvNameList: (nameList: string[]) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configFilterAdvNameList(nameList, s, f),
    ),
  devEUI: (v: string) =>
    configPromise((s, f) => MKSBInterfaceConfig.configDEVEUI(v, s, f)),
  appEUI: (v: string) =>
    configPromise((s, f) => MKSBInterfaceConfig.configAPPEUI(v, s, f)),
  appKey: (v: string) =>
    configPromise((s, f) => MKSBInterfaceConfig.configAPPKEY(v, s, f)),
  devAddr: (v: string) =>
    configPromise((s, f) => MKSBInterfaceConfig.configDEVADDR(v, s, f)),
  appSkey: (v: string) =>
    configPromise((s, f) => MKSBInterfaceConfig.configAPPSKEY(v, s, f)),
  nwkSkey: (v: string) =>
    configPromise((s, f) => MKSBInterfaceConfig.configNWKSKEY(v, s, f)),
  ch: (chl: number, chh: number) =>
    configPromise((s, f) => MKSBInterfaceConfig.configCHL(chl, chh, s, f)),
  dr: (dr: number) =>
    configPromise((s, f) => MKSBInterfaceConfig.configDR(dr, s, f)),
  uplinkStrategy: (
    isOn: boolean,
    transmissions: number,
    drl: number,
    drh: number,
  ) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configUplinkStrategy(
        isOn,
        transmissions,
        drl,
        drh,
        s,
        f,
      ),
    ),
  dutyCycle: (isOn: boolean) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configDutyCycleStatus(isOn, s, f),
    ),
  adrAckLimit: (v: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLorawanADRACKLimit(v, s, f),
    ),
  adrAckDelay: (v: number) =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.configLorawanADRACKDelay(v, s, f),
    ),
  restartDevice: () =>
    configPromise((s, f) =>
      MKSBInterfaceConfig.restartDeviceWithSucBlock(s, f),
    ),
};

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

async function readStep(
  msg: string,
  read: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await read();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

/** 对齐 MKSBSLoRaSettingModel readDataWithSucBlock */
export async function readConnectionSettings(): Promise<ConnectionSettingsState> {
  await waitForBleIdle();
  const base: ConnectionSettingsState = {...DEFAULT_CONNECTION_SETTINGS};

  const modemRes = await readStep('Read Modem Error', msbRead.lorawanModem);
  base.modem = deviceModemToUiModel(numField(modemRes, 'modem') || 1);

  const regionRes = await readStep('Read Region Error', msbRead.lorawanRegion);
  const deviceRegionKey = numField(regionRes, 'region');
  base.deviceRegionKey = deviceRegionKey;
  base.region = exchangeRegionFromDevice(deviceRegionKey);

  base.devEUI = strField(
    await readStep('Read DevEUI Error', msbRead.lorawanDEVEUI),
    'devEUI',
  );
  base.appEUI = strField(
    await readStep('Read AppEUI Error', msbRead.lorawanAPPEUI),
    'appEUI',
  );
  base.appKey = strField(
    await readStep('Read AppKey Error', msbRead.lorawanAPPKEY),
    'appKey',
  );
  base.devAddr = strField(
    await readStep('Read DevAddr Error', msbRead.lorawanDEVADDR),
    'devAddr',
  );
  base.appSKey = strField(
    await readStep('Read AppSKEY Error', msbRead.lorawanAPPSKEY),
    'appSkey',
  );
  base.nwkSKey = strField(
    await readStep('Read NWKSKEY Error', msbRead.lorawanNWKSKEY),
    'nwkSkey',
  );

  if (!base.needAdvanceSetting) {
    return base;
  }

  if (showCHSection(base.region)) {
    const ch = await readStep('Read CH Error', msbRead.lorawanCH);
    base.CHL = numField(ch, 'CHL');
    base.CHH = numField(ch, 'CHH');
  }
  if (showDutySection(base.region)) {
    const duty = await readStep(
      'Read Duty Cycle Error',
      msbRead.lorawanDutyCycleStatus,
    );
    base.dutyIsOn = boolField(duty, 'isOn');
  }
  if (showJoinSection(base.region)) {
    const dr = await readStep('Read Dr For Join Error', msbRead.lorawanDR);
    base.join = numField(dr, 'DR');
  }
  const uplink = await readStep(
    'Read Uplink  Strategy Error',
    msbRead.lorawanUplinkStrategy,
  );
  base.adrIsOn = boolField(uplink, 'isOn');
  base.DRL = numField(uplink, 'DRL');
  base.DRH = numField(uplink, 'DRH');

  const limit = await readStep(
    'Read ADR ACK LIMIT Error',
    msbRead.lorawanADRACKLimit,
  );
  base.ackLimit = strField(limit, 'value') || '1';
  const delay = await readStep(
    'Read ADR ACK DELAY Error',
    msbRead.lorawanADRACKDelay,
  );
  base.ackDelay = strField(delay, 'value') || '1';

  return base;
}

/** 对齐 MKSBSLoRaSettingModel configDataWithSucBlock */
export async function configConnectionSettings(
  state: ConnectionSettingsState,
): Promise<void> {
  if (!validateConnectionSettings(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }

  const bleStepDelay = () =>
    new Promise<void>(r => setTimeout(r, 120));

  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg
          ? msg
          : `${msg}: ${detail}`,
      );
    }
  };

  await run('Config Modem Error', () =>
    msbConfig.modem(uiModemToDeviceModem(state.modem)),
  );
  await run('Config Region Error', () => msbConfig.region(state.region));
  await run('Config DevEUI Error', () => msbConfig.devEUI(state.devEUI));
  await run('Config AppEUI Error', () => msbConfig.appEUI(state.appEUI));

  if (state.modem === 1) {
    await run('Config DevAddr Error', () => msbConfig.devAddr(state.devAddr));
    await run('Config AppSKEY Error', () => msbConfig.appSkey(state.appSKey));
    await run('Config NWKSKEY Error', () => msbConfig.nwkSkey(state.nwkSKey));
  } else {
    await run('Config AppKey Error', () => msbConfig.appKey(state.appKey));
  }

  if (!state.needAdvanceSetting) {
    await run('Connect network error', () => msbConfig.restartDevice());
    return;
  }

  if (showCHSection(state.region)) {
    await run('Config CH Error', () =>
      msbConfig.ch(state.CHL, state.CHH),
    );
  }
  if (showDutySection(state.region)) {
    await run('Config Duty Cycle Error', () =>
      msbConfig.dutyCycle(state.dutyIsOn),
    );
  }
  if (showJoinSection(state.region)) {
    await run('Config DR For Join Error', () => msbConfig.dr(state.join));
  }
  await run('Config Uplink  Strategy Error', () =>
    msbConfig.uplinkStrategy(state.adrIsOn, 1, state.DRL, state.DRH),
  );
  await run('Config ADR ACK LIMIT Error', () =>
    msbConfig.adrAckLimit(Number(state.ackLimit)),
  );
  await run('Config ADR ACK DELAY Error', () =>
    msbConfig.adrAckDelay(Number(state.ackDelay)),
  );
  await run('Connect network error', () => msbConfig.restartDevice());
}

/** 对齐 MKSBSBleFixDataModel readDataWithSucBlock */
export async function readBleFixSettings(): Promise<BleFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep('Read Timeout Error', msbRead.blePositioningTimeout);
  const numberRes = await readStep(
    'Read Number Error',
    msbRead.blePositioningNumberOfMac,
  );
  const priorityRes = await readStep(
    'Read Ble Priority Error',
    msbRead.bluetoothFixMechanism,
  );
  const rssiRes = await readStep('Read Filter Rssi Error', msbRead.rssiFilterValue);
  const phyRes = await readStep('Read PHY Mode Error', msbRead.scanningPhyType);
  const relRes = await readStep(
    'Read Filter Relationship Error',
    msbRead.filterRelationship,
  );
  const devicePriority = numField(priorityRes, 'priority');
  return {
    timeout: strField(timeoutRes, 'timeout') || '1',
    number: strField(numberRes, 'number') || '1',
    priority: devicePriority === 0 ? 1 : 0,
    rssi: numField(rssiRes, 'rssi'),
    phy: numField(phyRes, 'phyType'),
    relationship: numField(relRes, 'relationship'),
  };
}

/** 对齐 MKSBSBleFixDataModel configDataWithSucBlock */
export async function configBleFixSettings(state: BleFixState): Promise<void> {
  if (!validateBleFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE);
  }
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Timeout Error', () =>
    msbConfig.blePositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config Number Error', () =>
    msbConfig.blePositioningNumberOfMac(parseInt(state.number, 10)),
  );
  const mechanismValue =
    state.priority === 1
      ? BluetoothFixMechanism.TimePriority
      : BluetoothFixMechanism.RssiPriority;
  await run('Config Ble Priority Error', () =>
    msbConfig.bluetoothFixMechanism(mechanismValue),
  );
  await run('Config Filter Rssi Error', () =>
    msbConfig.rssiFilterValue(state.rssi),
  );
  await run('Config PHY Mode Error', () =>
    msbConfig.scanningPhyType(state.phy as PHYMode),
  );
  await run('Config Filter Relationship Error', () =>
    msbConfig.filterRelationship(state.relationship),
  );
}

/** 对齐 MKSBLCGpsFixModel */
export async function readGpsFixSettings(): Promise<GpsFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read Positioning Timeout Error',
    msbRead.lcPositioningTimeout,
  );
  const pdopRes = await readStep('Read PDOP Error', msbRead.lcPDOP);
  const extremeRes = await readStep(
    'Read Extrme Mode Error',
    msbRead.lcGpsExtremeMode,
  );
  return {
    timeout: strField(timeoutRes, 'timeout') || '60',
    pdop: strField(pdopRes, 'pdop') || '25',
    extremeMode: Boolean(extremeRes.isOn),
  };
}

export async function configGpsFixSettings(state: GpsFixState): Promise<void> {
  if (!validateGpsFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_GPS);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Positioning Timeout Error', () =>
    msbConfig.lcPositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config PDOP Error', () =>
    msbConfig.lcPDOP(parseInt(state.pdop, 10)),
  );
  await run('Config Extrme Mode Error', () =>
    msbConfig.lcGpsExtremeMode(state.extremeMode),
  );
}

/** 对齐 MKSBWifiFixModel */
export async function readWifiFixSettings(): Promise<WifiFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read positioning timeout error',
    msbRead.wifiPositioningTimeout,
  );
  const numberRes = await readStep(
    'Read number of BSSID error',
    msbRead.wifiNumberOfBSSID,
  );
  const dataTypeRes = await readStep('Read Data Type error', msbRead.wifiDataType);
  const mechanismRes = await readStep(
    'Read Mechanism error',
    msbRead.wifiFixMechanism,
  );
  const deviceMechanism = Number(mechanismRes.mechanism ?? 0);
  return {
    timeout: strField(timeoutRes, 'interval') || '1',
    number: strField(numberRes, 'number') || '1',
    dataType: Number(dataTypeRes.dataType ?? 0),
    mechanism: deviceMechanism === 0 ? 1 : 0,
  };
}

export async function configWifiFixSettings(state: WifiFixState): Promise<void> {
  if (!validateWifiFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_WIFI);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      throw new Error(apiErrorMessage(e) === 'Operation failed' ? msg : msg);
    }
  };
  await run('Config positioning timeout error', () =>
    msbConfig.wifiPositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config number of BSSID error', () =>
    msbConfig.wifiNumberOfBSSID(parseInt(state.number, 10)),
  );
  await run('Config Data Type error', () => msbConfig.wifiDataType(state.dataType));
  const mechanismValue = state.mechanism === 0 ? 1 : 0;
  await run('Config Mechanism error', () =>
    msbConfig.wifiFixMechanism(mechanismValue),
  );
}

/** 对齐 MKSBLRGpsFixModel */
export async function readLrGpsFixSettings(): Promise<LrGpsFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read Positioning Timeout Error',
    msbRead.lrPositioningTimeout,
  );
  const thresholdRes = await readStep(
    'Read Statellite Threshold Error',
    msbRead.lrSatelliteThreshold,
  );
  const dataTypeRes = await readStep(
    'Read GPS Data Type Error',
    msbRead.lrGpsDataType,
  );
  const systemRes = await readStep(
    'Read Positioning System Error',
    msbRead.lrPositioningSystem,
  );
  const aidingRes = await readStep(
    'Read Autonomous Aiding Error',
    msbRead.lrAutonomousAiding,
  );
  const llRes = await readStep(
    'Read Latitude Longitude Error',
    msbRead.lrLatitudeLongitude,
  );
  const ephemerisRes = await readStep(
    'Read Notify On Ephemeris Error',
    msbRead.lrNotifyOnEphemeris,
  );
  return {
    timeout: strField(timeoutRes, 'timeout') || '5',
    threshold: strField(thresholdRes, 'threshold') || '4',
    dataType: Number(dataTypeRes.dataType ?? 0),
    positionSystem: Number(systemRes.system ?? 0),
    aiding: Boolean(aidingRes.isOn),
    latitude: strField(llRes, 'latitude') || '0',
    longitude: strField(llRes, 'longitude') || '0',
    ephemerisStart: Boolean(ephemerisRes.start),
    ephemerisEnd: Boolean(ephemerisRes.end),
  };
}

export async function configLrGpsFixSettings(state: LrGpsFixState): Promise<void> {
  if (!validateLrGpsFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_LR_GPS);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      throw new Error(apiErrorMessage(e) === 'Operation failed' ? msg : msg);
    }
  };
  await run('Config Positioning Timeout Error', () =>
    msbConfig.lrPositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config Statellite Threshold Error', () =>
    msbConfig.lrSatelliteThreshold(parseInt(state.threshold, 10)),
  );
  await run('Config GPS Data Type Error', () =>
    msbConfig.lrGpsDataType(state.dataType),
  );
  await run('Config Positioning System Error', () =>
    msbConfig.lrPositioningSystem(state.positionSystem),
  );
  await run('Config Autonomous Aiding Error', () =>
    msbConfig.lrAutonomousAiding(state.aiding),
  );
  if (state.aiding) {
    await run('Config Latitude Longitude Error', () =>
      msbConfig.lrLatitudeLongitude(
        parseInt(state.latitude, 10),
        parseInt(state.longitude, 10),
      ),
    );
    await run('Config Notify On Ephemeris Error', () =>
      msbConfig.lrNotifyOnEphemeris(state.ephemerisStart, state.ephemerisEnd),
    );
  }
}

/** 对齐 MKCTOutdoorFixModel */
export async function readOutdoorFixSettings(): Promise<OutdoorFixState> {
  await waitForBleIdle();
  const bleRes = await readStep(
    'Read Outdoor BLE Report Interval Error',
    msbRead.outdoorBLEReportInterval,
  );
  const gpsRes = await readStep(
    'Read Outdoor GPS Report Interval Error',
    msbRead.outdoorGPSReportInterval,
  );
  return {
    bleInterval: strField(bleRes, 'interval') || '1',
    gpsInterval: strField(gpsRes, 'interval') || '1',
  };
}

export async function configOutdoorFixSettings(
  state: OutdoorFixState,
): Promise<void> {
  if (!validateOutdoorFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_OUTDOOR);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Outdoor BLE Report Interval Error', () =>
    msbConfig.outdoorBLEReportInterval(parseInt(state.bleInterval, 10)),
  );
  await run('Config Outdoor GPS Report Interval Error', () =>
    msbConfig.outdoorGPSReportInterval(parseInt(state.gpsInterval, 10)),
  );
}

function readAdvNameListPromise(): Promise<string[]> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        MKSBInterface.read_filter_adv_name_list(
          data => {
            const payload = data as {result?: unknown};
            const r = payload?.result;
            if (Array.isArray(r)) {
              resolve(parseFilterAdvNameList(r as Uint8Array[]));
              return;
            }
            if (
              r &&
              typeof r === 'object' &&
              Array.isArray((r as {nameList?: string[]}).nameList)
            ) {
              resolve((r as {nameList: string[]}).nameList);
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

/** 对齐 MKSBFilterByMacModel */
export async function readFilterByMacSettings(): Promise<FilterByListState> {
  await waitForBleIdle();
  const matchRes = await readStep(
    'Read Filter Precise Match Error',
    msbRead.filterByMacPreciseMatch,
  );
  const filterRes = await readStep(
    'Read Reverse Filter Error',
    msbRead.filterByMacReverseFilter,
  );
  const listRes = await readStep('Read Mac List Error', msbRead.filterMACAddressList);
  return {
    match: boolField(matchRes, 'isOn'),
    filter: boolField(filterRes, 'isOn'),
    items: formatHexList(listRes.macList),
  };
}

export async function configFilterByMacSettings(
  state: FilterByListState,
): Promise<void> {
  const macList = state.items.map(s => s.trim()).filter(Boolean);
  if (!validateMacList(macList)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Filter Precise Match Error', () =>
    msbConfig.filterByMacPreciseMatch(state.match),
  );
  await run('Config Reverse Filter Error', () =>
    msbConfig.filterByMacReverseFilter(state.filter),
  );
  await run('Config Mac List Error', () =>
    msbConfig.filterMACAddressList(macList),
  );
}

/** 对齐 MKSBFilterByAdvNameModel */
export async function readFilterByAdvNameSettings(): Promise<FilterByListState> {
  await waitForBleIdle();
  const matchRes = await readStep(
    'Read Filter Precise Match Error',
    msbRead.filterByAdvNamePreciseMatch,
  );
  const filterRes = await readStep(
    'Read Reverse Filter Error',
    msbRead.filterByAdvNameReverseFilter,
  );
  let nameList: string[] = [];
  try {
    nameList = await readAdvNameListPromise();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(
      detail === 'Operation failed'
        ? 'Read Adv Name List Error'
        : `Read Adv Name List Error: ${detail}`,
    );
  }
  return {
    match: boolField(matchRes, 'isOn'),
    filter: boolField(filterRes, 'isOn'),
    items: nameList,
  };
}

export async function configFilterByAdvNameSettings(
  state: FilterByListState,
): Promise<void> {
  const nameList = state.items.map(s => s.trim()).filter(Boolean);
  if (!validateAdvNameList(nameList)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Filter Precise Match Error', () =>
    msbConfig.filterByAdvNamePreciseMatch(state.match),
  );
  await run('Config Reverse Filter Error', () =>
    msbConfig.filterByAdvNameReverseFilter(state.filter),
  );
  await run('Config Adv Name List Error', () =>
    msbConfig.filterAdvNameList(nameList),
  );
}

export type {ConnectionSettingsState};
export type {BleFixState} from './bleFixModel';
export type {GpsFixState, OutdoorFixState} from './gpsFixModel';
export type {FilterByListState} from './filterByListModel';

export type MessageTypePayloadState = {
  deviceInfo: {type: number; maxTimes: number};
  heartbeat: {type: number; maxTimes: number};
  lowPower: {type: number; maxTimes: number};
  event: {type: number; maxTimes: number};
  gpsLimit: {type: number; maxTimes: number};
  position: {type: number; maxTimes: number};
};

/** 对齐 MKSBMessageTypeModel readDataWithSucBlock */
export async function readMessageTypeSettings(): Promise<MessageTypePayloadState> {
  await waitForBleIdle();
  const steps: Array<[string, () => Promise<Record<string, unknown>>]> = [
    ['Read Device Info Payload Error', msbRead.deviceInfoPayloadData],
    ['Read Heartbeat Payload Error', msbRead.heartbeatPayloadData],
    ['Read Low-Power Payload Error', msbRead.lowPowerPayloadData],
    ['Read Event Payload Error', msbRead.eventPayloadData],
    ['Read Gps Payload Error', msbRead.gpsLimitPayloadData],
    ['Read Positioning Payload Error', msbRead.positioningPayloadData],
  ];
  const results: Array<{type: number; maxTimes: number}> = [];
  for (const [msg, read] of steps) {
    try {
      results.push(parsePayloadReadResult(await read()));
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
    }
  }
  const [deviceInfo, heartbeat, lowPower, event, gpsLimit, position] = results;
  return {deviceInfo, heartbeat, lowPower, event, gpsLimit, position};
}

/** 对齐 MKSBMessageTypeModel configDataWithSucBlock */
export async function configMessageTypeSettings(
  state: MessageTypePayloadState,
): Promise<void> {
  await waitForBleIdle();
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const steps: Array<
    [string, (type: number, times: number) => Promise<void>, {type: number; maxTimes: number}]
  > = [
    ['Config Device Info Payload Error', msbConfig.deviceInfoPayload, state.deviceInfo],
    ['Config Heartbeat Payload Error', msbConfig.heartbeatPayload, state.heartbeat],
    ['Config Low-Power Payload Error', msbConfig.lowPowerPayload, state.lowPower],
    ['Config Event Payload Error', msbConfig.eventPayload, state.event],
    ['Config Gps Payload Error', msbConfig.gpsLimitPayload, state.gpsLimit],
    ['Config Positioning Payload Error', msbConfig.positioningPayload, state.position],
  ];
  for (const [msg, config, payload] of steps) {
    try {
      await config(payload.type, payload.maxTimes + 1);
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  }
}

/** 解析 payload 读结果：retransmissionTimes 为 1~4，UI 下标为 times-1 */
export function parsePayloadReadResult(
  res: Record<string, unknown>,
): {type: number; maxTimes: number} {
  const type = Number(res.type ?? 0);
  const retrans = Number(res.retransmissionTimes ?? 1);
  return {type, maxTimes: Math.max(0, Math.min(3, retrans - 1))};
}

export function apiErrorMessage(e: unknown): string {
  if (e instanceof Error) {
    return e.message || 'Operation failed';
  }
  return 'Operation failed';
}
