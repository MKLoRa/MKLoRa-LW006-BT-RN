/**
 * MKSBCentralManager — BLE 中心管理（1:1 对齐 MKSBCentralManager.m / MKSBOperation.m / CBPeripheral+MKSBAdd.m）
 */

import {
  BleManager,
  Device,
  Characteristic,
  Subscription,
  State,
} from 'react-native-ble-plx';
import {PermissionsAndroid, Platform} from 'react-native';
import {
  binaryByHex,
  getDecimalWithHex,
  getDecimalStringWithHex,
  hexStringFromData,
  signedHexTurnString,
  stringToData,
} from '../utils/BleHexUtils';
import {
  CentralConnectStatus,
  CentralManagerStatus,
  PROTOCOL,
  ScannedDeviceModel,
} from './MKSBSKDDefines';
import {TaskOperationID} from './TaskOperationID';
import {
  mk_sb_contentKey,
  mk_sb_totalNumKey,
  parseReadDataWithCharacteristic,
  type TaskParseResult,
} from './MKSBFTaskAdopter';
import {clearDebuggerLogs} from '../utils/debuggerLogStorage';
import {getConnectedMacAddress} from '../utils/sbSession';
import {buildPasswordCommand} from './protocol/CommandBuilder';
import {base64ToBytes, bytesToBase64, utf8Decode} from '../utils/base64';
import {
  extractSbServiceDataHex,
  getSbScanServiceFilter,
  SB_ADV_PAYLOAD_HEX_LEN,
} from '../utils/sbScanAdvertisement';

export const NOTIFICATIONS = {
  connectStateChanged: 'mk_sb_peripheralConnectStateChangedNotification',
  centralStateChanged: 'mk_sb_centralManagerStateChangedNotification',
  deviceDisconnectType: 'mk_sb_deviceDisconnectTypeNotification',
} as const;

export type SdkResponse = {msg: string; code: string; result: unknown};

type SuccessCallback = (data: SdkResponse) => void;
type FailedCallback = (error: Error) => void;

interface PendingOperation {
  operationID: TaskOperationID;
  successBlock?: SuccessCallback;
  failureBlock?: FailedCallback;
  packetChunks?: Uint8Array[];
  commandBlock?: () => Promise<void>;
  /** ee 分包配置：先按序写入多帧（间隔 50ms），再等待最终 notify */
  chunkedWrites?: string[];
}

export interface ScanDelegate {
  mk_sb_receiveDevice?: (device: ScannedDeviceModel) => void;
  mk_sb_startScan?: () => void;
  mk_sb_stopScan?: () => void;
}

export interface LogDelegate {
  mk_sb_receiveLog?: (log: string) => void;
}

export interface StorageDataDelegate {
  mk_sb_receiveStorageData?: (content: string) => void;
}

/** TabBar 层断开通知（对齐 MKMPTabBarController addNotifications） */
export interface TabBarDisconnectListener {
  onDisconnectType?: (type: string) => void;
  onConnectStateChanged?: () => void;
  onCentralStateChanged?: () => void;
}

function normalizeUuid(uuid: string): string {
  return uuid.replace(/-/g, '').toUpperCase();
}

function shortUuid(uuid: string): string {
  const n = normalizeUuid(uuid);
  return n.length >= 8 ? n.substring(4, 8) : n;
}

/** SB 配置应答 fallback：1 字节 CMD → TaskOperationID */
const CONFIG_CMD_TO_TASK: Partial<Record<string, TaskOperationID>> = {
  '10': TaskOperationID.mk_sb_taskPowerOffOperation,
  '11': TaskOperationID.mk_sb_taskRestartDeviceOperation,
  '12': TaskOperationID.mk_sb_taskFactoryResetOperation,
  '13': TaskOperationID.mk_sb_taskConfigDeviceTimeOperation,
  '14': TaskOperationID.mk_sb_taskConfigTimeZoneOperation,
  '1b': TaskOperationID.mk_sb_taskConfigWorkModeOperation,
  '1c': TaskOperationID.mk_sb_taskConfigShutdownPayloadStatusOperation,
  '1d': TaskOperationID.mk_sb_taskConfigOFFByButtonOperation,
  '1e': TaskOperationID.mk_sb_taskConfigLowPowerPayloadStatusOperation,
  '1f': TaskOperationID.mk_sb_taskConfigLowPowerPromptOperation,
  '20': TaskOperationID.mk_sb_taskConfigHeartbeatIntervalOperation,
  '21': TaskOperationID.mk_sb_taskConfigThreeAxisWakeupConditionsOperation,
  '22': TaskOperationID.mk_sb_taskConfigThreeAxisMotionParametersOperation,
  '23': TaskOperationID.mk_sb_taskConfigBuzzerSoundTypeOperation,
  '24': TaskOperationID.mk_sb_taskConfigVibrationIntensityOperation,
  '26': TaskOperationID.mk_sb_taskResetMotorStateOperation,
  '27': TaskOperationID.mk_sb_taskConfigIndicatorSettingsOperation,
  '29': TaskOperationID.mk_sb_taskBatteryResetOperation,
  '2b': TaskOperationID.mk_sb_taskConfigAutoPowerOnOperation,
  '30': TaskOperationID.mk_sb_taskConfigNeedPasswordOperation,
  '31': TaskOperationID.mk_sb_taskConfigPasswordOperation,
  '32': TaskOperationID.mk_sb_taskConfigBroadcastTimeoutOperation,
  '33': TaskOperationID.mk_sb_taskConfigTxPowerOperation,
  '34': TaskOperationID.mk_sb_taskConfigDeviceNameOperation,
  '35': TaskOperationID.mk_sb_taskConfigAdvIntervalOperation,
  '3f': TaskOperationID.mk_sb_taskConfigStandbyModePositioningStrategyOperation,
  '40': TaskOperationID.mk_sb_taskConfigPeriodicModePositioningStrategyOperation,
  '41': TaskOperationID.mk_sb_taskConfigPeriodicModeReportIntervalOperation,
  '42': TaskOperationID.mk_sb_taskConfigTimingModePositioningStrategyOperation,
  '43': TaskOperationID.mk_sb_taskConfigTimingModeReportingTimePointOperation,
  '44': TaskOperationID.mk_sb_taskConfigMotionModeEventsOperation,
  '45': TaskOperationID.mk_sb_taskConfigMotionModeNumberOfFixOnStartOperation,
  '46': TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnStartOperation,
  '47': TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalInTripOperation,
  '48': TaskOperationID.mk_sb_taskConfigMotionModePosStrategyInTripOperation,
  '49': TaskOperationID.mk_sb_taskConfigMotionModeTripEndTimeoutOperation,
  '4a': TaskOperationID.mk_sb_taskConfigMotionModeNumberOfFixOnEndOperation,
  '4b': TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalOnEndOperation,
  '4c': TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnEndOperation,
  '4d': TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnStationaryOperation,
  '4e': TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalOnStationaryOperation,
  '50': TaskOperationID.mk_sb_taskConfigScanningPHYTypeOperation,
  '51': TaskOperationID.mk_sb_taskConfigRssiFilterValueOperation,
  '52': TaskOperationID.mk_sb_taskConfigFilterRelationshipOperation,
  '53': TaskOperationID.mk_sb_taskConfigFilterByMacPreciseMatchOperation,
  '54': TaskOperationID.mk_sb_taskConfigFilterByMacReverseFilterOperation,
  '55': TaskOperationID.mk_sb_taskConfigFilterMACAddressListOperation,
  '56': TaskOperationID.mk_sb_taskConfigFilterByAdvNamePreciseMatchOperation,
  '57': TaskOperationID.mk_sb_taskConfigFilterByAdvNameReverseFilterOperation,
  '5a': TaskOperationID.mk_sb_taskConfigFilterByBeaconStatusOperation,
  '5b': TaskOperationID.mk_sb_taskConfigFilterByBeaconMajorOperation,
  '5c': TaskOperationID.mk_sb_taskConfigFilterByBeaconMinorOperation,
  '5d': TaskOperationID.mk_sb_taskConfigFilterByBeaconUUIDOperation,
  '5e': TaskOperationID.mk_sb_taskConfigFilterByUIDStatusOperation,
  '5f': TaskOperationID.mk_sb_taskConfigFilterByUIDNamespaceIDOperation,
  '60': TaskOperationID.mk_sb_taskConfigFilterByUIDInstanceIDOperation,
  '61': TaskOperationID.mk_sb_taskConfigFilterByURLStatusOperation,
  '62': TaskOperationID.mk_sb_taskConfigFilterByURLContentOperation,
  '63': TaskOperationID.mk_sb_taskConfigFilterByTLMStatusOperation,
  '64': TaskOperationID.mk_sb_taskConfigFilterByTLMVersionOperation,
  '65': TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconStatusOperation,
  '66': TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconMajorOperation,
  '67': TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconMinorOperation,
  '68': TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconUUIDOperation,
  '69': TaskOperationID.mk_sb_taskConfigFilterByBXPDeviceInfoStatusOperation,
  '6a': TaskOperationID.mk_sb_taskConfigBXPAccFilterStatusOperation,
  '6b': TaskOperationID.mk_sb_taskConfigBXPTHFilterStatusOperation,
  '6c': TaskOperationID.mk_sb_taskConfigFilterByBXPButtonStatusOperation,
  '6d': TaskOperationID.mk_sb_taskConfigFilterByBXPButtonAlarmStatusOperation,
  '6e': TaskOperationID.mk_sb_taskConfigFilterByBXPTagIDStatusOperation,
  '6f': TaskOperationID.mk_sb_taskConfigPreciseMatchTagIDStatusOperation,
  '70': TaskOperationID.mk_sb_taskConfigReverseFilterTagIDStatusOperation,
  '71': TaskOperationID.mk_sb_taskConfigFilterBXPTagIDListOperation,
  '72': TaskOperationID.mk_sb_taskConfigFilterByPirStatusOperation,
  '73': TaskOperationID.mk_sb_taskConfigFilterByPirDetectionStatusOperation,
  '74': TaskOperationID.mk_sb_taskConfigFilterByPirSensorSensitivityOperation,
  '75': TaskOperationID.mk_sb_taskConfigFilterByPirDoorStatusOperation,
  '76': TaskOperationID.mk_sb_taskConfigFilterByPirDelayResponseStatusOperation,
  '77': TaskOperationID.mk_sb_taskConfigFilterByPirMajorOperation,
  '78': TaskOperationID.mk_sb_taskConfigFilterByPirMinorOperation,
  '79': TaskOperationID.mk_sb_taskConfigFilterByOtherStatusOperation,
  '7a': TaskOperationID.mk_sb_taskConfigFilterByOtherRelationshipOperation,
  '7b': TaskOperationID.mk_sb_taskConfigFilterByOtherConditionsOperation,
  '7d': TaskOperationID.mk_sb_taskConfigWifiDataTypeOperation,
  '7e': TaskOperationID.mk_sb_taskConfigWifiFixMechanismOperation,
  '7f': TaskOperationID.mk_sb_taskConfigWifiPositioningTimeoutOperation,
  '80': TaskOperationID.mk_sb_taskConfigWifiNumberOfBSSIDOperation,
  '81': TaskOperationID.mk_sb_taskConfigBluetoothFixMechanismOperation,
  '82': TaskOperationID.mk_sb_taskConfigBlePositioningTimeoutOperation,
  '83': TaskOperationID.mk_sb_taskConfigBlePositioningNumberOfMacOperation,
  '84': TaskOperationID.mk_sb_taskConfigGPSPositioningOperation,
  '8f': TaskOperationID.mk_sb_taskConfigOfflineFixOperation,
  '85': TaskOperationID.mk_sb_taskConfigLCGpsExtrmeModeStatusOperation,
  '86': TaskOperationID.mk_sb_taskConfigLCPositioningTimeoutOperation,
  '87': TaskOperationID.mk_sb_taskConfigLCPDOPOperation,
  '88': TaskOperationID.mk_sb_taskConfigLRGPSDataTypeOperation,
  '89': TaskOperationID.mk_sb_taskConfigLRPositioningTimeoutOperation,
  '8a': TaskOperationID.mk_sb_taskConfigLRStatelliteThresholdOperation,
  '8b': TaskOperationID.mk_sb_taskConfigLRPositioningSystemOperation,
  '8c': TaskOperationID.mk_sb_taskConfigLRAutonomousAidingOperation,
  '8d': TaskOperationID.mk_sb_taskConfigLRLatitudeLongitudeOperation,
  '8e': TaskOperationID.mk_sb_taskConfigLRNotifyOnEphemerisStatusOperation,
  '91': TaskOperationID.mk_sb_taskConfigRegionOperation,
  '92': TaskOperationID.mk_sb_taskConfigModemOperation,
  '93': TaskOperationID.mk_sb_taskConfigDEVEUIOperation,
  '94': TaskOperationID.mk_sb_taskConfigAPPEUIOperation,
  '95': TaskOperationID.mk_sb_taskConfigAPPKEYOperation,
  '96': TaskOperationID.mk_sb_taskConfigDEVADDROperation,
  '97': TaskOperationID.mk_sb_taskConfigAPPSKEYOperation,
  '98': TaskOperationID.mk_sb_taskConfigNWKSKEYOperation,
  '99': TaskOperationID.mk_sb_taskConfigCHValueOperation,
  '9a': TaskOperationID.mk_sb_taskConfigDRValueOperation,
  '9b': TaskOperationID.mk_sb_taskConfigUplinkStrategyOperation,
  '9c': TaskOperationID.mk_sb_taskConfigDutyCycleStatusOperation,
  '9d': TaskOperationID.mk_sb_taskConfigLorawanADRACKLimitOperation,
  '9e': TaskOperationID.mk_sb_taskConfigLorawanADRACKDelayOperation,
  '9f': TaskOperationID.mk_sb_taskConfigTimeSyncIntervalOperation,
  'a0': TaskOperationID.mk_sb_taskConfigNetworkCheckIntervalOperation,
  'a1': TaskOperationID.mk_sb_taskConfigDeviceInfoPayloadOperation,
  'a2': TaskOperationID.mk_sb_taskConfigHeartbeatPayloadOperation,
  'a3': TaskOperationID.mk_sb_taskConfigLowPowerPayloadOperation,
  'a4': TaskOperationID.mk_sb_taskConfigEventPayloadOperation,
  'a5': TaskOperationID.mk_sb_taskConfigGPSLimitPayloadOperation,
  'a6': TaskOperationID.mk_sb_taskConfigPositioningPayloadOperation,
  'b0': TaskOperationID.mk_sb_taskConfigDownlinkPositioningStrategyOperation,
  'b1': TaskOperationID.mk_sb_taskConfigManDownDetectionStatusOperation,
  'b2': TaskOperationID.mk_sb_taskConfigManDownPositioningStrategyOperation,
  'b3': TaskOperationID.mk_sb_taskConfigManDownDetectionTimeoutOperation,
  'b4': TaskOperationID.mk_sb_taskConfigManDownReportIntervalOperation,
  'b5': TaskOperationID.mk_sb_taskConfigAlarmTypeOperation,
  'b6': TaskOperationID.mk_sb_taskConfigExitAlarmTypeTimeOperation,
  'b7': TaskOperationID.mk_sb_taskConfigAlertAlarmTriggerModeOperation,
  'b8': TaskOperationID.mk_sb_taskConfigAlertAlarmPositioningStrategyOperation,
  'b9': TaskOperationID.mk_sb_taskConfigAlertAlarmNotifyEventOperation,
  'ba': TaskOperationID.mk_sb_taskConfigSosAlarmTriggerModeOperation,
  'bb': TaskOperationID.mk_sb_taskConfigSosAlarmPositioningStrategyOperation,
  'bc': TaskOperationID.mk_sb_taskConfigSosAlarmReportIntervalOperation,
  'bd': TaskOperationID.mk_sb_taskConfigSosAlarmNotifyEventOperation,
  'c0': TaskOperationID.mk_sb_taskReadNumberOfDaysStoredDataOperation,
  'c1': TaskOperationID.mk_sb_taskClearAllDatasOperation,
  'c2': TaskOperationID.mk_sb_taskPauseSendLocalDataOperation,
  'd0': TaskOperationID.mk_sb_taskConfigOutdoorBLEReportIntervalOperation,
  'd1': TaskOperationID.mk_sb_taskConfigOutdoorGPSReportIntervalOperation,
  '58': TaskOperationID.mk_sb_taskConfigFilterAdvNameListOperation,
};

class MKSBCentralManager {
  private static instance: MKSBCentralManager | null = null;
  private manager = new BleManager();
  private connectedDevice: Device | null = null;
  private subscriptions: Subscription[] = [];
  private deviceDisconnectedSub: Subscription | null = null;
  private passwordChar: Characteristic | null = null;
  /** AA02 sb_custom */
  private customChar: Characteristic | null = null;
  private logChar: Characteristic | null = null;
  private storageChar: Characteristic | null = null;
  private disconnectChar: Characteristic | null = null;
  /** 180A 设备信息 */
  private manufacturerChar: Characteristic | null = null;
  private deviceModelChar: Characteristic | null = null;
  private hardwareChar: Characteristic | null = null;
  private softwareChar: Characteristic | null = null;
  private firmwareChar: Characteristic | null = null;
  /** sb_*NotifySuccessKey */
  private notifyReady = {password: false, disconnect: false, custom: false};
  /** MKBLEBaseCentralManager readyToCommunication（notify 就绪，密码之前） */
  private bleReady = false;
  private logSubscription: Subscription | null = null;
  private storageSubscription: Subscription | null = null;
  private operationQueue: PendingOperation[] = [];
  private currentOperation: PendingOperation | null = null;
  private operationTimer: ReturnType<typeof setInterval> | null = null;
  private receiveTimerCount = 0;
  /** 当前任务是否已收到应答（防止 notify 早于 write 完成时提前启动下一任务） */
  private opFinished = false;
  private opWaitResolve: (() => void) | null = null;
  private opWaitReject: ((e: Error) => void) | null = null;
  private bleState: State = State.Unknown;
  private isScanning = false;
  /** iOS 部分广播包 manufacturer 为空，缓存最近一次有效 content */
  private scanContentCache = new Map<string, string>();

  connectStatus: CentralConnectStatus = CentralConnectStatus.Unknown;
  delegate?: ScanDelegate;
  logDelegate?: LogDelegate;
  storageDataDelegate?: StorageDataDelegate;
  /** 对齐 iOS notifyLogData：为 false 时不向上层派发日志 */
  private logNotifyEnabled = false;
  private storageNotifyEnabled = false;
  disconnectTypeCallback?: (type: string) => void;
  private tabBarDisconnectListener: TabBarDisconnectListener | null = null;
  private disconnectTypeNotified = false;
  private suppressConnectStateAlert = false;
  private suppressDisconnectAlertsForDfu = false;

  constructor() {
    this.attachBleStateListener();
  }

  private attachBleStateListener(): void {
    this.manager.onStateChange(state => {
      const prev = this.bleState;
      this.bleState = state;
      // 仅连接中由 PoweredOn 变为不可用才提示（避免启动时 Unknown/Resetting 误弹窗）
      if (
        prev === State.PoweredOn &&
        state !== State.PoweredOn &&
        this.connectStatus === CentralConnectStatus.Connected
      ) {
        this.tabBarDisconnectListener?.onCentralStateChanged?.();
      }
    }, true);
  }

  setTabBarDisconnectListener(listener: TabBarDisconnectListener | null): void {
    this.tabBarDisconnectListener = listener;
  }

  suppressNextConnectStateAlert(): void {
    this.suppressConnectStateAlert = true;
  }

  prepareForDfuTeardown(): void {
    this.suppressDisconnectAlertsForDfu = true;
    this.suppressNextConnectStateAlert();
  }

  /**
   * Android DFU 前释放 ble-plx（对齐原生：先断连再交给 Nordic 独占 GATT）。
   * cancelConnection 不足以释放控制器上的连接句柄，必须 destroy BleManager。
   */
  async teardownBleForDfu(): Promise<void> {
    this.prepareForDfuTeardown();
    this.stopScan();
    await this.disconnect();
    for (const sub of this.subscriptions) {
      sub.remove();
    }
    this.subscriptions = [];
    this.deviceDisconnectedSub = null;
    this.passwordChar = null;
    this.customChar = null;
    this.disconnectChar = null;
    this.logChar = null;
    this.storageChar = null;
    this.manufacturerChar = null;
    this.deviceModelChar = null;
    this.hardwareChar = null;
    this.softwareChar = null;
    this.firmwareChar = null;
    try {
      await this.manager.destroy();
    } catch {
      /* ignore */
    }
    this.manager = new BleManager();
    this.attachBleStateListener();
  }

  /** Android：Nordic DFU 启动前释放 ble-plx GATT，避免 GATT CONN TIMEOUT / MTU 冲突 */
  async disconnectForDfu(): Promise<void> {
    await this.teardownBleForDfu();
  }

  clearDisconnectTypeNotified(): void {
    this.disconnectTypeNotified = false;
  }

  private notifyDisconnectType(type: string): void {
    this.disconnectTypeNotified = true;
    this.disconnectTypeCallback?.(type);
    this.tabBarDisconnectListener?.onDisconnectType?.(type);
  }

  private notifyConnectStateChangedIfNeeded(): void {
    if (this.suppressDisconnectAlertsForDfu) {
      this.suppressDisconnectAlertsForDfu = false;
      this.suppressConnectStateAlert = false;
      return;
    }
    if (this.suppressConnectStateAlert || this.disconnectTypeNotified) {
      this.suppressConnectStateAlert = false;
      return;
    }
    this.tabBarDisconnectListener?.onConnectStateChanged?.();
    this.suppressConnectStateAlert = false;
  }

  private attachDeviceDisconnectMonitor(device: Device): void {
    this.deviceDisconnectedSub?.remove();
    this.deviceDisconnectedSub = device.onDisconnected(() => {
      void this.handleUnexpectedDisconnect();
    });
  }

  private clearConnectionResources(): void {
    this.stopReceiveTimer();
    const disconnectErr = new Error('Device disconnected');
    const activeOp = this.currentOperation;
    const queuedOps = this.operationQueue.splice(0);
    if (activeOp) {
      activeOp.failureBlock?.(disconnectErr);
    }
    for (const op of queuedOps) {
      op.failureBlock?.(disconnectErr);
    }
    this.opFinished = true;
    this.opWaitReject?.(disconnectErr);
    this.opWaitResolve = null;
    this.opWaitReject = null;
    this.deviceDisconnectedSub?.remove();
    this.deviceDisconnectedSub = null;
    this.subscriptions.forEach(s => s.remove());
    this.subscriptions = [];
    this.currentOperation = null;
    this.bleReady = false;
    this.notifyReady = {password: false, disconnect: false, custom: false};
    this.connectedDevice = null;
    this.passwordChar = null;
    this.customChar = null;
    this.disconnectChar = null;
    this.logChar = null;
    this.storageChar = null;
    this.manufacturerChar = null;
    this.deviceModelChar = null;
    this.hardwareChar = null;
    this.softwareChar = null;
    this.firmwareChar = null;
    this.logSubscription?.remove();
    this.logSubscription = null;
    this.logNotifyEnabled = false;
    this.storageSubscription?.remove();
    this.storageSubscription = null;
    this.storageNotifyEnabled = false;
    this.connectStatus = CentralConnectStatus.Disconnect;
  }

  private async handleUnexpectedDisconnect(): Promise<void> {
    if (this.connectStatus === CentralConnectStatus.Disconnect) {
      return;
    }
    const shouldNotify =
      this.connectStatus === CentralConnectStatus.Connected;
    const mac = getConnectedMacAddress();
    if (mac) {
      await clearDebuggerLogs(mac);
    }
    this.clearConnectionResources();
    if (shouldNotify) {
      this.notifyConnectStateChangedIfNeeded();
    }
  }

  static shared(): MKSBCentralManager {
    if (!MKSBCentralManager.instance) {
      MKSBCentralManager.instance = new MKSBCentralManager();
    }
    return MKSBCentralManager.instance;
  }

  static sharedDealloc(): void {
    const inst = MKSBCentralManager.instance;
    if (!inst) {
      return;
    }
    MKSBCentralManager.instance = null;
    if (Platform.OS === 'android') {
      void inst.teardownBleForDfu();
      return;
    }
    inst.prepareForDfuTeardown();
    inst.stopScan();
    void inst.disconnect();
  }

  centralStatus(): CentralManagerStatus {
    return this.bleState === State.PoweredOn
      ? CentralManagerStatus.Enable
      : CentralManagerStatus.Unable;
  }

  getPeripheral(): Device | null {
    return this.connectedDevice;
  }

  /** 对齐 MKBLEBaseCentralManager readyToCommunication（notify 就绪即可发任务） */
  isReadyToCommunicate(): boolean {
    return (
      this.bleReady &&
      this.connectedDevice !== null &&
      this.customChar !== null
    );
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    ]);
    return Object.values(granted).every(
      v => v === PermissionsAndroid.RESULTS.GRANTED,
    );
  }

  /** 等待蓝牙就绪（参考 MKBXPBDBleManager.state / onStateChange） */
  async ensureBluetoothReady(): Promise<boolean> {
    const current = await this.manager.state();
    this.bleState = current;
    if (current === State.PoweredOn) {
      return true;
    }
    if (Platform.OS === 'android') {
      try {
        await this.manager.enable();
      } catch {
        /* ignore */
      }
    }
    return new Promise(resolve => {
      const timeout = setTimeout(() => {
        sub.remove();
        resolve(false);
      }, 12000);
      const sub = this.manager.onStateChange(state => {
        this.bleState = state;
        if (state === State.PoweredOn) {
          clearTimeout(timeout);
          sub.remove();
          resolve(true);
        }
      }, true);
    });
  }

  async startScan(): Promise<void> {
    const permitted = await this.requestPermissions();
    if (!permitted) {
      return;
    }
    const ready = await this.ensureBluetoothReady();
    if (!ready) {
      return;
    }
    if (this.isScanning) {
      this.manager.stopDeviceScan();
    }
    this.isScanning = true;
    this.delegate?.mk_sb_startScan?.();

    // 对齐 MKMKSBCentralManager.m startScan → scanForPeripheralsWithServices:AA04
    const serviceFilter =
      Platform.OS === 'ios' ? getSbScanServiceFilter() : null;

    this.manager.startDeviceScan(
      serviceFilter,
      {allowDuplicates: true},
      (error, device) => {
        if (error || !device) {
          return;
        }
        const model = this.parseAdvertisement(device);
        if (model) {
          this.delegate?.mk_sb_receiveDevice?.(model);
        }
      },
    );
  }

  stopScan(): void {
    if (!this.isScanning) {
      return;
    }
    this.isScanning = false;
    this.scanContentCache.clear();
    this.manager.stopDeviceScan();
    this.delegate?.mk_sb_stopScan?.();
  }

  private formatMacFromHex(macHex: string): string {
    const pairs: string[] = [];
    for (let i = 0; i < 12; i += 2) {
      pairs.push(macHex.substring(i, i + 2));
    }
    return pairs.join(':');
  }

  private extractAdvPayloadHex(device: Device): string | null {
    let content = extractSbServiceDataHex(device);
    if (content) {
      this.scanContentCache.set(device.id, content);
    } else {
      content = this.scanContentCache.get(device.id) ?? null;
    }
    return content;
  }

  private parseAdvertisement(device: Device): ScannedDeviceModel | null {
    const rssi = device.rssi;
    if (rssi == null || rssi === 127) {
      return null;
    }

    const content = this.extractAdvPayloadHex(device);
    if (!content || content.length !== SB_ADV_PAYLOAD_HEX_LEN) {
      return null;
    }

    const deviceType = content.substring(0, 2);
    const hardModule = content.substring(2, 4) === '01';
    const macAddress = this.formatMacFromHex(
      content.substring(4, 16).toUpperCase(),
    );
    const txPower = parseInt(signedHexTurnString(content.substring(16, 18)), 10);
    const battery = getDecimalStringWithHex(content, 18, 2);
    const voltage = `${(getDecimalWithHex(content, 20, 4) * 0.001).toFixed(3)}`;

    const stateHex = content.substring(24, 26);
    const binary = binaryByHex(stateHex);
    const needPassword = binary.length >= 8 && binary.charAt(0) === '1';
    const workMode =
      binary.length >= 8
        ? String(parseInt(binary.substring(1, 8), 2))
        : '0';

    const deviceName = device.localName ?? device.name ?? '';

    return {
      id: device.id,
      rssi,
      deviceName,
      deviceType,
      hardModule,
      txPower: Number.isFinite(txPower) ? txPower : 0,
      battery,
      voltage,
      needPassword,
      workMode,
      macAddress,
      connectable: device.isConnectable ?? true,
    };
  }

  async connectPeripheral(deviceId: string, password?: string): Promise<Device> {
    this.suppressNextConnectStateAlert();
    this.stopScan();
    this.stopReceiveTimer();
    this.operationQueue = [];
    this.currentOperation = null;
    this.opFinished = true;
    try {
      this.connectStatus = CentralConnectStatus.Connecting;
      if (this.connectedDevice?.id !== deviceId) {
        await this.disconnect();
      }
      this.connectedDevice = await this.manager.connectToDevice(deviceId, {
        timeout: 15000,
      });
      await this.connectedDevice.discoverAllServicesAndCharacteristics();
      await this.setupCharacteristics();
      this.bleReady = true;

      if (password && password.length === 8) {
        const ok = await this.sendPasswordToDevice(password);
        if (!ok) {
          throw new Error('Password Error');
        }
      }

      this.connectStatus = CentralConnectStatus.Connected;
      this.clearDisconnectTypeNotified();
      this.attachDeviceDisconnectMonitor(this.connectedDevice);
      return this.connectedDevice;
    } catch (e) {
      this.connectStatus = CentralConnectStatus.ConnectedFailed;
      await this.disconnect();
      throw e instanceof Error ? e : new Error(String(e));
    }
  }

  private sbConnectSuccess(): boolean {
    if (
      !this.notifyReady.password ||
      !this.notifyReady.disconnect ||
      !this.notifyReady.custom
    ) {
      return false;
    }
    return (
      this.manufacturerChar != null &&
      this.deviceModelChar != null &&
      this.hardwareChar != null &&
      this.softwareChar != null &&
      this.firmwareChar != null &&
      this.passwordChar != null &&
      this.disconnectChar != null &&
      this.customChar != null &&
      this.logChar != null &&
      this.storageChar != null
    );
  }

  private async setupCharacteristics(): Promise<void> {
    if (!this.connectedDevice) {
      return;
    }
    this.passwordChar = null;
    this.customChar = null;
    this.disconnectChar = null;
    this.logChar = null;
    this.storageChar = null;
    this.manufacturerChar = null;
    this.deviceModelChar = null;
    this.hardwareChar = null;
    this.softwareChar = null;
    this.firmwareChar = null;
    this.notifyReady = {password: false, disconnect: false, custom: false};

    const services = await this.connectedDevice.services();
    for (const service of services) {
      const serviceShort = shortUuid(service.uuid);
      const chars = await service.characteristics();
      for (const char of chars) {
        const short = shortUuid(char.uuid);
        if (serviceShort === PROTOCOL.DIS_SERVICE) {
          if (short === '2A29') {
            this.manufacturerChar = char;
          } else if (short === '2A24') {
            this.deviceModelChar = char;
          } else if (short === '2A27') {
            this.hardwareChar = char;
          } else if (short === '2A28') {
            this.softwareChar = char;
          } else if (short === '2A26') {
            this.firmwareChar = char;
          }
          continue;
        }
        if (serviceShort !== PROTOCOL.SERVICE_CUSTOM) {
          continue;
        }
        if (short === PROTOCOL.CHAR_PASSWORD) {
          this.passwordChar = char;
          if (char.isNotifiable) {
            await this.enableCharacteristicNotify(char, short, data => {
              this.onOperationCharacteristicNotify(short, data);
            });
          }
        } else if (short === PROTOCOL.CHAR_CUSTOM) {
          this.customChar = char;
          if (char.isNotifiable) {
            await this.enableCharacteristicNotify(char, short, data => {
              this.onOperationCharacteristicNotify(short, data);
            });
          }
        } else if (short === PROTOCOL.CHAR_LOG) {
          this.logChar = char;
        } else if (short === PROTOCOL.CHAR_STORAGE) {
          this.storageChar = char;
        } else if (short === PROTOCOL.CHAR_DISCONNECT) {
          this.disconnectChar = char;
          if (char.isNotifiable) {
            await this.enableCharacteristicNotify(char, short, data => {
              this.onCentralManagerNotify(short, data);
            });
          }
        }
      }
    }

    if (!this.customChar) {
      throw new Error('AA02 characteristic not found');
    }

    await this.waitForSbConnectSuccess();
  }

  /** 对齐 didUpdateNotificationStateForCharacteristic → sb_updateCurrentNotifySuccess */
  private markNotifyReady(shortUuid: string): void {
    if (shortUuid === PROTOCOL.CHAR_PASSWORD) {
      this.notifyReady.password = true;
    } else if (shortUuid === PROTOCOL.CHAR_DISCONNECT) {
      this.notifyReady.disconnect = true;
    } else if (shortUuid === PROTOCOL.CHAR_CUSTOM) {
      this.notifyReady.custom = true;
    }
  }

  private async enableCharacteristicNotify(
    char: Characteristic,
    charShort: string,
    onData: (data: Uint8Array) => void,
  ): Promise<void> {
    const sub = char.monitor((err, c) => {
      if (err) {
        return;
      }
      this.markNotifyReady(charShort);
      if (c?.value) {
        onData(base64ToBytes(c.value));
      }
    });
    this.subscriptions.push(sub);

    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      if (char.isNotifying) {
        this.markNotifyReady(charShort);
        return;
      }
      await new Promise<void>(r => setTimeout(r, 100));
      try {
        if (!this.connectedDevice) {
          break;
        }
        const chars = await this.connectedDevice.characteristicsForService(
          char.serviceUUID,
        );
        const refreshed = chars.find(
          (c: Characteristic) => shortUuid(c.uuid) === charShort,
        );
        if (refreshed?.isNotifying) {
          this.markNotifyReady(charShort);
          return;
        }
      } catch {
        /* retry */
      }
    }
    // Android ble-plx 有时 isNotifying 不翻转，monitor 已建立则视为就绪
    this.markNotifyReady(charShort);
  }

  private updateNotifyReadyFlags(chars: Characteristic[]): void {
    for (const char of chars) {
      if (!char.isNotifying) {
        continue;
      }
      this.markNotifyReady(shortUuid(char.uuid));
    }
  }

  /** 对齐 sb_connectSuccess：AA00/01/02 notify 确认 + 全部特征就绪 */
  private async waitForSbConnectSuccess(): Promise<void> {
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      if (this.sbConnectSuccess()) {
        return;
      }
      await new Promise<void>(r => setTimeout(r, 100));
      if (!this.connectedDevice) {
        throw new Error('Device disconnected');
      }
      try {
        const services = await this.connectedDevice.services();
        for (const service of services) {
          this.updateNotifyReadyFlags(await service.characteristics());
        }
      } catch {
        /* retry */
      }
    }
    throw new Error('Notify enable timeout');
  }

  /** 对齐 MKSBCentralManager didUpdateValue：AA01 断开类型（不进 operation 队列） */
  private onCentralManagerNotify(shortUuid: string, data: Uint8Array): void {
    if (shortUuid === PROTOCOL.CHAR_DISCONNECT) {
      const hex = hexStringFromData(data);
      if (hex.length >= 10) {
        this.notifyDisconnectType(hex.substring(8, 10));
      }
    }
  }

  /** 对齐 MKBLEBaseCentralManager didUpdateValue → executing operation（AA00/AA02） */
  private onOperationCharacteristicNotify(shortUuid: string, data: Uint8Array): void {
    const parsed = parseReadDataWithCharacteristic(shortUuid, data);
    if (!('operationID' in parsed)) {
      return;
    }

    // 密码应答走 AA00；空 state 的半截帧不结束 operation（避免误报 Password Error）
    if (parsed.operationID === TaskOperationID.mk_sb_connectPasswordOperation) {
      const hex = hexStringFromData(data);
      const state = (parsed.result as {state?: string}).state ?? '';
      if (__DEV__) {
        console.log('[MKSBCentralManager] AA00 notify:', hex, 'state:', state);
      }
      if (!state) {
        if (
          this.currentOperation?.operationID ===
          TaskOperationID.mk_sb_connectPasswordOperation
        ) {
          this.receiveTimerCount = 0;
        }
        return;
      }
      if (
        !this.currentOperation ||
        this.currentOperation.operationID !==
          TaskOperationID.mk_sb_connectPasswordOperation
      ) {
        return;
      }
      this.dataParserReceivedData(parsed.operationID, parsed.result);
      return;
    }

    if (!this.currentOperation) {
      return;
    }

    // AA02 配置应答：无效/半截帧不结束 operation（对齐密码 AA00 处理）
    if ('success' in parsed.result) {
      const hex = hexStringFromData(data);
      if (__DEV__) {
        console.log('[MKSBCentralManager] AA02 config notify:', hex, parsed);
      }
      // ed01 单帧 + ee01 分包（Adv Name cmd 58 等）配置应答
      const validConfigAck =
        hex.length >= 10 &&
        (hex.startsWith('ed01') || hex.startsWith('ee01'));
      if (!validConfigAck) {
        this.receiveTimerCount = 0;
        return;
      }
    }

    const operationID = this.resolveNotifyOperationId(parsed, data);
    this.dataParserReceivedData(operationID, parsed.result);
  }

  /** 配置应答若 parser 未识别 cmd，用 1 字节 CMD 映射当前任务 */
  private resolveNotifyOperationId(
    parsed: TaskParseResult,
    data: Uint8Array,
  ): TaskOperationID {
    if (!('operationID' in parsed)) {
      return TaskOperationID.mk_sb_defaultTaskOperationID;
    }
    let opId = parsed.operationID;
    if (
      opId !== TaskOperationID.mk_sb_defaultTaskOperationID ||
      !this.currentOperation ||
      !('success' in parsed.result)
    ) {
      return opId;
    }
    const hex = hexStringFromData(data);
    if (hex.length < 6 || !hex.startsWith('ed')) {
      return opId;
    }
    const cmd = hex.substring(4, 6);
    const expected = CONFIG_CMD_TO_TASK[cmd];
    if (expected === this.currentOperation.operationID) {
      return expected;
    }
    return opId;
  }

  private dataParserReceivedData(
    operationID: TaskOperationID,
    returnData: Record<string, unknown>,
  ): void {
    if (!this.currentOperation || this.currentOperation.operationID !== operationID) {
      return;
    }
    this.receiveTimerCount = 0;
    const totalNum = returnData[mk_sb_totalNumKey];
    if (typeof totalNum === 'string' || typeof totalNum === 'number') {
      const chunk = returnData[mk_sb_contentKey];
      if (chunk instanceof Uint8Array) {
        this.currentOperation.packetChunks =
          this.currentOperation.packetChunks ?? [];
        this.currentOperation.packetChunks.push(chunk);
      }
      const expected = Number(totalNum);
      if ((this.currentOperation.packetChunks?.length ?? 0) >= expected) {
        this.completeOperation(null, this.currentOperation.packetChunks);
      }
      return;
    }
    this.completeOperation(null, returnData);
  }

  /** 对齐 MKSBCentralManager.m sendPasswordToDevice + MKSBOperation */
  private sendPasswordToDevice(password: string): Promise<boolean> {
    const char = this.passwordChar;
    if (!char) {
      return Promise.reject(new Error('Password characteristic not found'));
    }
    const commandHex = buildPasswordCommand(password);
    const bytes = stringToData(commandHex);
    if (__DEV__) {
      console.log('[MKSBCentralManager] password TX:', commandHex);
    }

    return new Promise<boolean>((resolve, reject) => {
      const op: PendingOperation = {
        operationID: TaskOperationID.mk_sb_connectPasswordOperation,
        successBlock: data => {
          const result = data.result as Record<string, unknown> | undefined;
          const state = String(result?.state ?? '');
          if (__DEV__) {
            console.log('[MKSBCentralManager] password result state:', state);
          }
          if (state === '01') {
            resolve(true);
            return;
          }
          reject(new Error('Password Error'));
        },
        failureBlock: () => reject(new Error('Password Error')),
        commandBlock: async () => {
          if (char.isWritableWithResponse) {
            await char.writeWithResponse(bytesToBase64(bytes));
          } else {
            await char.writeWithoutResponse(bytesToBase64(bytes));
          }
        },
      };
      this.enqueueOperation(op);
    });
  }

  addTaskWithTaskID(
    operationID: TaskOperationID,
    commandData: string,
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.isReadyToCommunicate()) {
      failureBlock?.(new Error('The current connection device is in disconnect'));
      return;
    }
    if (!commandData) {
      failureBlock?.(new Error('The data sent to the device cannot be empty'));
      return;
    }
    const char = this.customChar;
    if (!char) {
      failureBlock?.(new Error('Characteristic error'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      commandBlock: async () => {
        const bytes = stringToData(commandData);
        if (char.isWritableWithResponse) {
          await char.writeWithResponse(bytesToBase64(bytes));
        } else {
          await char.writeWithoutResponse(bytesToBase64(bytes));
        }
      },
    };
    this.enqueueOperation(op);
  }

  /**
   * ee 分包配置 Adv Name 列表：连发 chunkedWrites 后等待最终 notify
   */
  addChunkedConfigTask(
    operationID: TaskOperationID,
    chunkedWrites: string[],
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.isReadyToCommunicate()) {
      failureBlock?.(new Error('The current connection device is in disconnect'));
      return;
    }
    if (!chunkedWrites.length || !this.customChar) {
      failureBlock?.(new Error('Characteristic error'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      chunkedWrites,
      commandBlock: async () => {
        /* 数据已在 preflight 写入，此处只等待 notify */
      },
    };
    this.enqueueOperation(op);
  }

  private async writeCommandHex(commandData: string): Promise<void> {
    const char = this.customChar;
    if (!char) {
      throw new Error('Characteristic error');
    }
    const bytes = stringToData(commandData);
    if (char.isWritableWithResponse) {
      await char.writeWithResponse(bytesToBase64(bytes));
    } else {
      await char.writeWithoutResponse(bytesToBase64(bytes));
    }
  }

  private getCachedDisCharacteristic(shortUuidKey: string): Characteristic | null {
    switch (shortUuidKey) {
      case '2A24':
        return this.deviceModelChar;
      case '2A26':
        return this.firmwareChar;
      case '2A27':
        return this.hardwareChar;
      case '2A28':
        return this.softwareChar;
      case '2A29':
        return this.manufacturerChar;
      default:
        return null;
    }
  }

  addReadTaskWithTaskID(
    operationID: TaskOperationID,
    characteristicUuid: string,
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.connectedDevice) {
      failureBlock?.(new Error('Device disconnected'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      commandBlock: async () => {
        const target = characteristicUuid.toUpperCase();
        let char = this.getCachedDisCharacteristic(target);
        if (!char) {
          const services = await this.connectedDevice!.services();
          for (const s of services) {
            const chars = await s.characteristics();
            for (const c of chars) {
              if (shortUuid(c.uuid) === target) {
                char = c;
                break;
              }
            }
            if (char) {
              break;
            }
          }
        }
        if (!char) {
          throw new Error('Characteristic not found');
        }
        const data = await char.read();
        if (!data?.value) {
          throw new Error('Empty characteristic value');
        }
        this.onOperationCharacteristicNotify(
          shortUuid(char.uuid),
          base64ToBytes(data.value),
        );
      },
    };
    this.enqueueOperation(op);
  }

  private enqueueOperation(op: PendingOperation): void {
    this.operationQueue.push(op);
    if (!this.currentOperation) {
      this.runNextOperation();
    }
  }

  private async runNextOperation(): Promise<void> {
    const op = this.operationQueue.shift();
    if (!op) {
      return;
    }
    this.currentOperation = op;
    this.opFinished = false;
    this.opWaitResolve = null;
    this.opWaitReject = null;
    this.receiveTimerCount = 0;
    try {
      if (op.chunkedWrites?.length) {
        for (let i = 0; i < op.chunkedWrites.length; i++) {
          await this.writeCommandHex(op.chunkedWrites[i]);
          if (i < op.chunkedWrites.length - 1) {
            await new Promise<void>(r => setTimeout(r, 50));
          }
        }
      } else if (op.commandBlock) {
        await op.commandBlock();
      }
      if (!this.opFinished) {
        // 对齐 MKSBOperation startCommunication：commandBlock 后再开接收定时器
        this.startReceiveTimer();
        if (!this.opFinished) {
          await new Promise<void>((resolve, reject) => {
            this.opWaitResolve = resolve;
            this.opWaitReject = reject;
          });
        }
      }
    } catch (e) {
      if (!this.opFinished) {
        this.finishCurrentOperation(e as Error, null);
      }
    } finally {
      this.opWaitResolve = null;
      this.opWaitReject = null;
      this.runNextIfQueued();
    }
  }

  private startReceiveTimer(): void {
    this.stopReceiveTimer();
    this.operationTimer = setInterval(() => {
      this.receiveTimerCount += 1;
      if (this.receiveTimerCount >= 50) {
        this.completeOperation(new Error('Communication timeout'), null);
      }
    }, 100);
  }

  private stopReceiveTimer(): void {
    if (this.operationTimer) {
      clearInterval(this.operationTimer);
      this.operationTimer = null;
    }
  }

  private completeOperation(error: Error | null, returnData: unknown): void {
    this.finishCurrentOperation(error, returnData);
  }

  /** 结束当前 BLE 任务；下一任务仅在 runNextOperation 的 finally 中启动（对齐 iOS NSOperation 串行） */
  private finishCurrentOperation(error: Error | null, returnData: unknown): void {
    if (this.opFinished) {
      return;
    }
    this.opFinished = true;
    this.stopReceiveTimer();
    const op = this.currentOperation;
    this.currentOperation = null;
    if (!op) {
      this.opWaitReject?.(error ?? new Error('Request data error'));
      return;
    }
    if (error) {
      op.failureBlock?.(error);
      this.opWaitReject?.(error);
    } else if (returnData !== null && returnData !== undefined) {
      op.successBlock?.({msg: 'success', code: '1', result: returnData});
      this.opWaitResolve?.();
    } else {
      const reqErr = new Error('Request data error');
      op.failureBlock?.(reqErr);
      this.opWaitReject?.(reqErr);
    }
  }

  private runNextIfQueued(): void {
    if (this.operationQueue.length > 0 && !this.currentOperation) {
      this.runNextOperation();
    }
  }

  async disconnect(): Promise<void> {
    const wasConnected =
      this.connectStatus === CentralConnectStatus.Connected;
    if (this.connectedDevice) {
      try {
        await this.manager.cancelDeviceConnection(this.connectedDevice.id);
      } catch {
        /* ignore */
      }
    }
    this.clearConnectionResources();
    if (wasConnected) {
      this.notifyConnectStateChangedIfNeeded();
    } else {
      this.suppressConnectStateAlert = false;
    }
  }

  notifyLogData(enable: boolean): boolean {
    if (
      this.connectStatus !== CentralConnectStatus.Connected ||
      !this.connectedDevice ||
      !this.logChar ||
      !this.logChar.isNotifiable
    ) {
      return false;
    }
    if (enable) {
      if (this.logSubscription) {
        this.logNotifyEnabled = true;
        return true;
      }
      this.logNotifyEnabled = true;
      this.logSubscription = this.logChar.monitor((err, c) => {
        if (err || !c?.value || !this.logNotifyEnabled) {
          return;
        }
        try {
          const text = utf8Decode(base64ToBytes(c.value)).trim();
          if (text) {
            this.logDelegate?.mk_sb_receiveLog?.(text);
          }
        } catch {
          /* ignore */
        }
      });
      return true;
    }
    this.logNotifyEnabled = false;
    this.logSubscription?.remove();
    this.logSubscription = null;
    return true;
  }

  notifyStorageData(enable: boolean): boolean {
    if (
      this.connectStatus !== CentralConnectStatus.Connected ||
      !this.connectedDevice ||
      !this.storageChar ||
      !this.storageChar.isNotifiable
    ) {
      return false;
    }
    if (enable) {
      this.storageNotifyEnabled = true;
      if (this.storageSubscription) {
        return true;
      }
      this.storageSubscription = this.storageChar.monitor((err, c) => {
        if (err || !c?.value || !this.storageNotifyEnabled) {
          return;
        }
        const hex = hexStringFromData(base64ToBytes(c.value));
        if (hex) {
          this.storageDataDelegate?.mk_sb_receiveStorageData?.(hex);
        }
      });
      return true;
    }
    this.storageNotifyEnabled = false;
    this.storageSubscription?.remove();
    this.storageSubscription = null;
    return true;
  }
}

export default MKSBCentralManager;
