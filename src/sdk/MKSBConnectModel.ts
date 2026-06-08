/**
 * MKSBConnectModel — 连接 + 时间同步（对齐 MKSBConnectModel.m）
 */

import MKSBCentralManager from './MKSBCentralManager';
import MKSBInterfaceConfig from './MKSBInterfaceConfig';
import {ScannedDeviceModel} from './MKSBSKDDefines';
import {clearDebuggerLogs} from '../utils/debuggerLogStorage';
import {
  clearConnectedMacAddress,
  getConnectedMacAddress,
  setConnectedMacAddress,
} from '../utils/sbSession';
import {
  clearSyncDataList,
  clearSyncSessionPrefs,
} from '../utils/syncDataStorage';

export interface ConnectOptions {
  deviceId: string;
  password?: string;
  deviceType?: string;
}

class MKSBConnectModel {
  private static instance: MKSBConnectModel | null = null;
  hasPassword = false;
  deviceType = '00';
  private debuggerMode = false;
  private dfuInProgress = false;

  static shared(): MKSBConnectModel {
    if (!MKSBConnectModel.instance) {
      MKSBConnectModel.instance = new MKSBConnectModel();
    }
    return MKSBConnectModel.instance;
  }

  async connectDevice(
    device: ScannedDeviceModel,
    password: string,
  ): Promise<void> {
    const needPwd = device.needPassword;
    const pwd = needPwd ? password.trim() : undefined;
    if (needPwd && (!pwd || pwd.length !== 8)) {
      throw new Error('The password should be 8 characters.');
    }

    const central = MKSBCentralManager.shared();
    await central.connectPeripheral(device.id, pwd);
    this.hasPassword = !!needPwd && !!pwd;
    this.deviceType = device.deviceType ?? '00';

    setConnectedMacAddress(device.macAddress ?? '');

    const synced = await this.configDate();
    if (!synced) {
      clearConnectedMacAddress();
      await central.disconnect();
      throw new Error('Config Date Error');
    }

    await clearSyncSessionPrefs();
    await clearSyncDataList();
  }

  async clearLocalDebuggerLogs(): Promise<void> {
    const mac = getConnectedMacAddress();
    if (!mac) {
      return;
    }
    await clearDebuggerLogs(mac);
  }

  setDebuggerMode(enabled: boolean): void {
    this.debuggerMode = enabled;
  }

  isDebuggerMode(): boolean {
    return this.debuggerMode;
  }

  setDfuInProgress(inProgress: boolean): void {
    this.dfuInProgress = inProgress;
  }

  isDfuInProgress(): boolean {
    return this.dfuInProgress;
  }

  async disconnectFromDevice(): Promise<void> {
    await this.clearLocalDebuggerLogs();
    MKSBCentralManager.shared().suppressNextConnectStateAlert();
    await MKSBCentralManager.shared().disconnect();
    this.hasPassword = false;
    this.deviceType = '00';
    clearConnectedMacAddress();
  }

  private configDate(): Promise<boolean> {
    const timestamp = Math.floor(Date.now() / 1000);
    return new Promise(resolve => {
      MKSBInterfaceConfig.configDeviceTime(
        timestamp,
        () => resolve(true),
        () => resolve(false),
      );
    });
  }
}

export default MKSBConnectModel;
