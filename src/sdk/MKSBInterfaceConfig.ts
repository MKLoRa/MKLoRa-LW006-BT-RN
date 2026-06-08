/**
 * MKSBInterface+MKSBConfig — full write/config API (aligned with iOS SDK)
 */

import {TaskOperationID} from './TaskOperationID';
import {fetchHexValue, getHexByBinary, hexStringFromSignedNumber} from '../utils/BleHexUtils';
import {
  BluetoothFixMechanism,
  PHYMode,
  DeviceMode,
  LoRaWanModem,
  FilterByOther,
  LoRaWanRegion,
  PositioningStrategy,
  TxPower,
} from './MKSBSKDDefines';
import type {IndicatorSettings} from './MKSBSKDDataAdopter';
import {
  type BLEFilterRawData,
  type FailedBlock,
  type SucBlock,
  type TimingModeTimePoint,
  buildAsciiContentCommand,
  buildAsciiNameCommand,
  buildFilterMacListCommand,
  buildFilterOtherConditionsCommand,
  buildFilterTagOrTofListCommand,
  buildHexFieldCommand,
  buildVariableHexCommand,
  configBool,
  configData,
  configPayloadMessageType,
  fetchBluetoothFixMechanismString,
  fetchPHYTypeString,
  fetchDeviceModeValue,
  fetchPositioningStrategyCommand,
  fetchTimingModeReportingTimePoint,
  fetchTxPower,
  lorawanRegionString,
  paramsError,
  parseIndicatorSettingsCommand,
  parseOtherRelationshipToCmd,
  passwordToHex,
  sendChunkedAdvNameList,
} from './MKSBConfigSupport';


export const MKSBInterfaceConfig = {
  configDeviceTime(timestamp: number, suc?: SucBlock, failed?: FailedBlock) {
    // 对齐 MKSBInterface+MKSBConfig.m sb_configDeviceTime（%1lx 拼接）
    const value = timestamp.toString(16);
    configData(
      TaskOperationID.mk_sb_taskConfigDeviceTimeOperation,
      `ed011304${value}`,
      suc,
      failed,
    );
  },
  configTimeZone(timeZone: number, suc?: SucBlock, failed?: FailedBlock) {
    if (timeZone < -24 || timeZone > 28) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigTimeZoneOperation, `ed011401${hexStringFromSignedNumber(timeZone)}`, suc, failed);
  },
  configHeartbeatInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 14400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigHeartbeatIntervalOperation, `ed012002${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configIndicatorSettings(settings: IndicatorSettings, suc?: SucBlock, failed?: FailedBlock) {
    const v = parseIndicatorSettingsCommand(settings);
    if (!v) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigIndicatorSettingsOperation, `ed012702${v}`, suc, failed);
  },
  configPassword(password: string, suc?: SucBlock, failed?: FailedBlock) {
    if (password.length !== 8) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigPasswordOperation, `ed013108${passwordToHex(password)}`, suc, failed);
  },
  configDeviceName(deviceName: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildAsciiNameCommand('ed0134', deviceName);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigDeviceNameOperation, cmd, suc, failed);
  },
  configWorkMode(deviceMode: DeviceMode, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigWorkModeOperation, `ed01030001${fetchDeviceModeValue(deviceMode)}`, suc, failed);
  },
  configStandbyModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigStandbyModePositioningStrategyOperation, `ed013f01${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configPeriodicModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigPeriodicModePositioningStrategyOperation, `ed014001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configPeriodicModeReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 14400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigPeriodicModeReportIntervalOperation, `ed014102${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configTimingModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigTimingModePositioningStrategyOperation, `ed014201${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configTimingModeReportingTimePoint(dataList: TimingModeTimePoint[], suc?: SucBlock, failed?: FailedBlock) {
    const d = fetchTimingModeReportingTimePoint(dataList);
    if (!d) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigTimingModeReportingTimePointOperation, `ed0143${d}`, suc, failed);
  },
  configMotionModePosStrategyOnStart(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnStartOperation, `ed014601${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModePosStrategyInTrip(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigMotionModePosStrategyInTripOperation, `ed014801${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModePosStrategyOnEnd(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnEndOperation, `ed014c01${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModeReportIntervalInTrip(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalInTripOperation, `ed014704${fetchHexValue(interval, 4)}`, suc, failed);
  },
  configMotionModeReportIntervalOnEnd(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 300) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalOnEndOperation, `ed014b02${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configRssiFilterValue(rssi: number, suc?: SucBlock, failed?: FailedBlock) {
    if (rssi < -127 || rssi > 0) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigRssiFilterValueOperation, `ed015101${hexStringFromSignedNumber(rssi)}`, suc, failed);
  },
  configScanningPHYType(mode: PHYMode, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigScanningPHYTypeOperation, `ed015001${fetchPHYTypeString(mode)}`, suc, failed);
  },
  configFilterMACAddressList(macList: string[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterMacListCommand(macList);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterMACAddressListOperation, cmd, suc, failed);
  },
  configFilterAdvNameList(nameList: string[], suc?: SucBlock, failed?: FailedBlock) {
    sendChunkedAdvNameList(nameList, suc, failed);
  },
  configFilterByBeaconUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed015d', uuid, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByBeaconUUIDOperation, cmd, suc, failed);
  },
  configFilterByUIDNamespaceID(namespaceID: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed015f', namespaceID, 10);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByUIDNamespaceIDOperation, cmd, suc, failed);
  },
  configFilterByUIDInstanceID(instanceID: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed0160', instanceID, 6);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByUIDInstanceIDOperation, cmd, suc, failed);
  },
  configFilterByURLContent(content: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildAsciiContentCommand('ed0162', content, 100);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByURLContentOperation, cmd, suc, failed);
  },
  configFilterByBXPBeaconUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed0168', uuid, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconUUIDOperation, cmd, suc, failed);
  },
  configFilterBXPTagIDList(tagIDList: string[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterTagOrTofListCommand('ed0171', tagIDList, 12);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterBXPTagIDListOperation, cmd, suc, failed);
  },
  configFilterByOtherRelationship(relationship: FilterByOther, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigFilterByOtherRelationshipOperation, `ed017a01${parseOtherRelationshipToCmd(relationship)}`, suc, failed);
  },
  configFilterByOtherConditions(conditions: BLEFilterRawData[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterOtherConditionsCommand(conditions);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByOtherConditionsOperation, cmd, suc, failed);
  },
  configRegion(region: LoRaWanRegion, suc?: SucBlock, failed?: FailedBlock) {
    // 对齐 MKSBInterface+MKSBConfig.m sb_configRegion → ed019101
    configData(
      TaskOperationID.mk_sb_taskConfigRegionOperation,
      `ed019101${lorawanRegionString(region)}`,
      suc,
      failed,
    );
  },
  configModem(modem: LoRaWanModem, suc?: SucBlock, failed?: FailedBlock) {
    // 对齐 sb_configModem → ed01920101(ABP) / ed01920102(OTAA)
    configData(
      TaskOperationID.mk_sb_taskConfigModemOperation,
      modem === LoRaWanModem.ABP ? 'ed01920101' : 'ed01920102',
      suc,
      failed,
    );
  },
  configDEVEUI(devEUI: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019308', devEUI, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigDEVEUIOperation, cmd, suc, failed);
  },
  configAPPEUI(appEUI: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019408', appEUI, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigAPPEUIOperation, cmd, suc, failed);
  },
  configAPPKEY(appKey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019510', appKey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigAPPKEYOperation, cmd, suc, failed);
  },
  configDEVADDR(devAddr: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019604', devAddr, 8);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigDEVADDROperation, cmd, suc, failed);
  },
  configAPPSKEY(appSkey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019710', appSkey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigAPPSKEYOperation, cmd, suc, failed);
  },
  configNWKSKEY(nwkSkey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed019810', nwkSkey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigNWKSKEYOperation, cmd, suc, failed);
  },
  configCHL(chlValue: number, chhValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (chlValue < 0 || chlValue > 95 || chhValue < chlValue || chhValue > 95) { paramsError(failed); return; }
    configData(
      TaskOperationID.mk_sb_taskConfigCHValueOperation,
      `ed019902${fetchHexValue(chlValue, 1)}${fetchHexValue(chhValue, 1)}`,
      suc,
      failed,
    );
  },
  configUplinkStrategy(isOn: boolean, transmissions: number, drl: number, drh: number, suc?: SucBlock, failed?: FailedBlock) {
    if (!isOn && (drl < 0 || drl > 6 || drh < drl || drh > 6 || transmissions < 1 || transmissions > 2)) { paramsError(failed); return; }
    configData(
      TaskOperationID.mk_sb_taskConfigUplinkStrategyOperation,
      `ed019b04${isOn ? '01' : '00'}${fetchHexValue(transmissions, 1)}${fetchHexValue(drl, 1)}${fetchHexValue(drh, 1)}`,
      suc,
      failed,
    );
  },
  configTxPower(txPower: TxPower, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigTxPowerOperation, `ed013301${fetchTxPower(txPower)}`, suc, failed);
  },
  configDeviceInfoPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_sb_taskConfigDeviceInfoPayloadOperation, 'ed01a102', type, times, suc, failed);
  },
  configHeartbeatPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_sb_taskConfigHeartbeatPayloadOperation, 'ed01a202', type, times, suc, failed);
  },
  configLowPowerPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_sb_taskConfigLowPowerPayloadOperation, 'ed01a302', type, times, suc, failed);
  },
  configEventPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_sb_taskConfigEventPayloadOperation, 'ed01a402', type, times, suc, failed);
  },
  configPositioningPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_sb_taskConfigPositioningPayloadOperation, 'ed01a602', type, times, suc, failed);
  },
  configGPSLimitPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_sb_taskConfigGPSLimitPayloadOperation, 'ed01a502', type, times, suc, failed);
  },
  configManDownDetectionStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigManDownDetectionStatusOperation, `ed01062001${isOn ? '01' : '00'}`, suc, failed);
  },
  configBluetoothFixMechanism(priority: BluetoothFixMechanism, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigBluetoothFixMechanismOperation, `ed018101${fetchBluetoothFixMechanismString(priority)}`, suc, failed);
  },
  configFilterByBXPButtonAlarmStatus(singlePress: boolean, doublePress: boolean, longPress: boolean, abnormalInactivity: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigFilterByBXPButtonAlarmStatusOperation, `ed016d04${singlePress ? '01' : '00'}${doublePress ? '01' : '00'}${longPress ? '01' : '00'}${abnormalInactivity ? '01' : '00'}`, suc, failed);
  },
  configFilterByBeaconMajorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByBeaconMajorOperation, `ed015b04${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBeaconMinorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByBeaconMinorOperation, `ed015c04${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBXPBeaconMajorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconMajorOperation, `ed016604${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBXPBeaconMinorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconMinorOperation, `ed016704${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByPirMajorMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByPirMajorOperation, `ed017704${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByPirMinorMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByPirMinorOperation, `ed017804${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByTLMVersion(version: number, suc?: SucBlock, failed?: FailedBlock) {
    let versionString = '00';
    if (version === 1) { versionString = '01'; }
    else if (version === 2) { versionString = '02'; }
    configData(TaskOperationID.mk_sb_taskConfigFilterByTLMVersionOperation, `ed016401${versionString}`, suc, failed);
  },
  configThreeAxisMotionParameters(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 10 || threshold > 250 || duration < 1 || duration > 50) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigThreeAxisMotionParametersOperation, `ed012202${fetchHexValue(threshold, 1)}${fetchHexValue(duration, 1)}`, suc, failed);
  },
  configThreeAxisWakeupConditions(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 1 || threshold > 20 || duration < 1 || duration > 10) { paramsError(failed); return; }
    configData(TaskOperationID.mk_sb_taskConfigThreeAxisWakeupConditionsOperation, `ed012102${fetchHexValue(threshold, 1)}${fetchHexValue(duration, 1)}`, suc, failed);
  },
  powerOffWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskPowerOffOperation, 'ed011000', suc, failed);
  },
  restartDeviceWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskRestartDeviceOperation, 'ed011100', suc, failed);
  },
  factoryResetWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskFactoryResetOperation, 'ed011200', suc, failed);
  },
  configShutdownPayloadStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigShutdownPayloadStatusOperation, isOn, 'ed011c0101', 'ed011c0100', suc, failed);
  },
  configOFFByButton(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigOFFByButtonOperation, isOn, 'ed011d0101', 'ed011d0100', suc, failed);
  },
  configLowPowerPayloadStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigLowPowerPayloadStatusOperation, isOn, 'ed011e0101', 'ed011e0100', suc, failed);
  },
  configLowPowerPrompt(prompt: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigLowPowerPromptOperation, `ed011f01${fetchHexValue(prompt, 1)}`, suc, failed);
  },
  configBuzzerSoundType(type: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigBuzzerSoundTypeOperation, `ed012301${fetchHexValue(type, 1)}`, suc, failed);
  },
  configVibrationIntensity(value: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigVibrationIntensityOperation, `ed012401${fetchHexValue(value, 1)}`, suc, failed);
  },
  resetMotorStateWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskResetMotorStateOperation, 'ed012600', suc, failed);
  },
  batteryResetWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskBatteryResetOperation, 'ed012900', suc, failed);
  },
  configAutoPowerOn(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigAutoPowerOnOperation, isOn, 'ed012b0101', 'ed012b0100', suc, failed);
  },
  configNeedPassword(need: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigNeedPasswordOperation, need, 'ed01300101', 'ed01300100', suc, failed);
  },
  configBroadcastTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigBroadcastTimeoutOperation, `ed013201${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configAdvInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigAdvIntervalOperation, `ed013501${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configMotionModeNumberOfFixOnStart(number: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigMotionModeNumberOfFixOnStartOperation, `ed014501${fetchHexValue(number, 1)}`, suc, failed);
  },
  configMotionModeTripEndTimeout(time: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigMotionModeTripEndTimeoutOperation, `ed014901${fetchHexValue(time, 1)}`, suc, failed);
  },
  configMotionModeNumberOfFixOnEnd(number: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigMotionModeNumberOfFixOnEndOperation, `ed014a01${fetchHexValue(number, 1)}`, suc, failed);
  },
  configMotionModePosStrategyOnStationary(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnStationaryOperation, `ed014d01${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModeReportIntervalOnStationary(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalOnStationaryOperation, `ed014e02${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configFilterRelationship(relationship: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigFilterRelationshipOperation, `ed015201${fetchHexValue(relationship, 1)}`, suc, failed);
  },
  configFilterByMacPreciseMatch(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByMacPreciseMatchOperation, isOn, 'ed01530101', 'ed01530100', suc, failed);
  },
  configFilterByMacReverseFilter(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByMacReverseFilterOperation, isOn, 'ed01540101', 'ed01540100', suc, failed);
  },
  configFilterByAdvNamePreciseMatch(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByAdvNamePreciseMatchOperation, isOn, 'ed01560101', 'ed01560100', suc, failed);
  },
  configFilterByAdvNameReverseFilter(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByAdvNameReverseFilterOperation, isOn, 'ed01570101', 'ed01570100', suc, failed);
  },
  configFilterByBeaconStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByBeaconStatusOperation, isOn, 'ed015a0101', 'ed015a0100', suc, failed);
  },
  configFilterByUIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByUIDStatusOperation, isOn, 'ed015e0101', 'ed015e0100', suc, failed);
  },
  configFilterByURLStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByURLStatusOperation, isOn, 'ed01610101', 'ed01610100', suc, failed);
  },
  configFilterByTLMStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByTLMStatusOperation, isOn, 'ed01630101', 'ed01630100', suc, failed);
  },
  configFilterByBXPBeaconStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconStatusOperation, isOn, 'ed01650101', 'ed01650100', suc, failed);
  },
  configFilterByBXPDeviceInfoStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByBXPDeviceInfoStatusOperation, isOn, 'ed01690101', 'ed01690100', suc, failed);
  },
  configBXPAccFilterStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigBXPAccFilterStatusOperation, isOn, 'ed016a0101', 'ed016a0100', suc, failed);
  },
  configBXPTHFilterStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigBXPTHFilterStatusOperation, isOn, 'ed016b0101', 'ed016b0100', suc, failed);
  },
  configFilterByBXPButtonStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByBXPButtonStatusOperation, isOn, 'ed016c0101', 'ed016c0100', suc, failed);
  },
  configFilterByBXPTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByBXPTagIDStatusOperation, isOn, 'ed016e0101', 'ed016e0100', suc, failed);
  },
  configPreciseMatchTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigPreciseMatchTagIDStatusOperation, isOn, 'ed016f0101', 'ed016f0100', suc, failed);
  },
  configReverseFilterTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigReverseFilterTagIDStatusOperation, isOn, 'ed01700101', 'ed01700100', suc, failed);
  },
  configFilterByPirStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByPirStatusOperation, isOn, 'ed01720101', 'ed01720100', suc, failed);
  },
  configFilterByPirDetectionStatus(status: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigFilterByPirDetectionStatusOperation, `ed017301${fetchHexValue(status, 1)}`, suc, failed);
  },
  configFilterByPirSensorSensitivity(sensitivity: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigFilterByPirSensorSensitivityOperation, `ed017401${fetchHexValue(sensitivity, 1)}`, suc, failed);
  },
  configFilterByPirDoorStatus(status: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigFilterByPirDoorStatusOperation, `ed017501${fetchHexValue(status, 1)}`, suc, failed);
  },
  configFilterByPirDelayResponseStatus(status: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigFilterByPirDelayResponseStatusOperation, `ed017601${fetchHexValue(status, 1)}`, suc, failed);
  },
  configFilterByOtherStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigFilterByOtherStatusOperation, isOn, 'ed01790101', 'ed01790100', suc, failed);
  },
  configWifiFixMechanism(mechanism: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigWifiFixMechanismOperation, `ed017e01${fetchHexValue(mechanism, 1)}`, suc, failed);
  },
  configWifiPositioningTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigWifiPositioningTimeoutOperation, `ed017f01${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configWifiNumberOfBSSID(number: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigWifiNumberOfBSSIDOperation, `ed018001${fetchHexValue(number, 1)}`, suc, failed);
  },
  configBlePositioningTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigBlePositioningTimeoutOperation, `ed018201${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configBlePositioningNumberOfMac(number: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigBlePositioningNumberOfMacOperation, `ed018301${fetchHexValue(number, 1)}`, suc, failed);
  },
  configGPSPositioning(type: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigGPSPositioningOperation, `ed018401${fetchHexValue(type, 1)}`, suc, failed);
  },
  configLCGpsExtrmeModeStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigLCGpsExtrmeModeStatusOperation, isOn, 'ed01850101', 'ed01850100', suc, failed);
  },
  configLCPositioningTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigLCPositioningTimeoutOperation, `ed018602${fetchHexValue(timeout, 2)}`, suc, failed);
  },
  configLCPDOP(pdop: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigLCPDOPOperation, `ed018701${fetchHexValue(pdop, 1)}`, suc, failed);
  },
  configLRPositioningTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigLRPositioningTimeoutOperation, `ed018901${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configLRStatelliteThreshold(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigLRStatelliteThresholdOperation, `ed018a01${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configOfflineFix(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigOfflineFixOperation, isOn, 'ed018f0101', 'ed018f0100', suc, failed);
  },
  configDR(drValue: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigDRValueOperation, `ed019a01${fetchHexValue(drValue, 1)}`, suc, failed);
  },
  configDutyCycleStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_sb_taskConfigDutyCycleStatusOperation, isOn, 'ed019c0101', 'ed019c0100', suc, failed);
  },
  configLorawanADRACKLimit(value: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigLorawanADRACKLimitOperation, `ed019d01${fetchHexValue(value, 1)}`, suc, failed);
  },
  configLorawanADRACKDelay(value: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigLorawanADRACKDelayOperation, `ed019e01${fetchHexValue(value, 1)}`, suc, failed);
  },
  configTimeSyncInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigTimeSyncIntervalOperation, `ed019f01${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configLorawanNetworkCheckInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigNetworkCheckIntervalOperation, `ed01a001${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configDownlinkPositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigDownlinkPositioningStrategyOperation, `ed01b001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configManDownPositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigManDownPositioningStrategyOperation, `ed01b201${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configManDownDetectionTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigManDownDetectionTimeoutOperation, `ed01b301${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configManDownReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigManDownReportIntervalOperation, `ed01b402${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configAlarmType(type: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigAlarmTypeOperation, `ed01b501${fetchHexValue(type, 1)}`, suc, failed);
  },
  configExitAlarmTypeTime(time: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigExitAlarmTypeTimeOperation, `ed01b601${fetchHexValue(time, 1)}`, suc, failed);
  },
  configAlertAlarmTriggerMode(mode: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigAlertAlarmTriggerModeOperation, `ed01b701${fetchHexValue(mode, 1)}`, suc, failed);
  },
  configAlertAlarmPositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigAlertAlarmPositioningStrategyOperation, `ed01b801${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configSosAlarmTriggerMode(mode: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigSosAlarmTriggerModeOperation, `ed01ba01${fetchHexValue(mode, 1)}`, suc, failed);
  },
  configSosAlarmPositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigSosAlarmPositioningStrategyOperation, `ed01bb01${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configSosAlarmReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigSosAlarmReportIntervalOperation, `ed01bc02${fetchHexValue(interval, 2)}`, suc, failed);
  },
  readNumberOfDaysStoredData(days: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskReadNumberOfDaysStoredDataOperation, `ed01c002${fetchHexValue(days, 2)}`, suc, failed);
  },
  clearAllDatasWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskClearAllDatasOperation, 'ed01c100', suc, failed);
  },
  configOutdoorBLEReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigOutdoorBLEReportIntervalOperation, `ed01d001${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configOutdoorGPSReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_sb_taskConfigOutdoorGPSReportIntervalOperation, `ed01d102${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configOffByButton(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    MKSBInterfaceConfig.configOFFByButton(isOn, suc, failed);
  },
  configManDownDetection(
    detection: boolean,
    start: boolean,
    end: boolean,
    suc?: SucBlock,
    failed?: FailedBlock,
  ) {
    const bits = `00000${end ? '1' : '0'}${start ? '1' : '0'}${detection ? '1' : '0'}`;
    configData(
      TaskOperationID.mk_sb_taskConfigManDownDetectionStatusOperation,
      `ed01b101${getHexByBinary(bits)}`,
      suc,
      failed,
    );
  },
  configAlertAlarmNotifyEvent(
    start: boolean,
    end: boolean,
    suc?: SucBlock,
    failed?: FailedBlock,
  ) {
    const bits = `000000${end ? '1' : '0'}${start ? '1' : '0'}`;
    configData(
      TaskOperationID.mk_sb_taskConfigAlertAlarmNotifyEventOperation,
      `ed01b901${getHexByBinary(bits)}`,
      suc,
      failed,
    );
  },
  configSosAlarmNotifyEvent(
    start: boolean,
    end: boolean,
    suc?: SucBlock,
    failed?: FailedBlock,
  ) {
    const bits = `000000${end ? '1' : '0'}${start ? '1' : '0'}`;
    configData(
      TaskOperationID.mk_sb_taskConfigSosAlarmNotifyEventOperation,
      `ed01bd01${getHexByBinary(bits)}`,
      suc,
      failed,
    );
  },
  pauseSendLocalData(pause: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(
      TaskOperationID.mk_sb_taskPauseSendLocalDataOperation,
      pause ? 'ed01c20100' : 'ed01c20101',
      suc,
      failed,
    );
  },
  configWifiDataType(dataType: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(
      TaskOperationID.mk_sb_taskConfigWifiDataTypeOperation,
      `ed017d01${fetchHexValue(dataType, 1)}`,
      suc,
      failed,
    );
  },
  configLRGPSDataType(dataType: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(
      TaskOperationID.mk_sb_taskConfigLRGPSDataTypeOperation,
      `ed018801${fetchHexValue(dataType, 1)}`,
      suc,
      failed,
    );
  },
  configLRPositioningSystem(system: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(
      TaskOperationID.mk_sb_taskConfigLRPositioningSystemOperation,
      `ed018b01${fetchHexValue(system, 1)}`,
      suc,
      failed,
    );
  },
  configLRAutonomousAiding(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(
      TaskOperationID.mk_sb_taskConfigLRAutonomousAidingOperation,
      isOn,
      'ed018c0101',
      'ed018c0100',
      suc,
      failed,
    );
  },
  configLRLatitudeLongitude(latitude: number, longitude: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(
      TaskOperationID.mk_sb_taskConfigLRLatitudeLongitudeOperation,
      `ed018d08${fetchHexValue(latitude, 4)}${fetchHexValue(longitude, 4)}`,
      suc,
      failed,
    );
  },
  configLRNotifyOnEphemerisStatus(start: boolean, end: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const bits = `000000${end ? '1' : '0'}${start ? '1' : '0'}`;
    configData(
      TaskOperationID.mk_sb_taskConfigLRNotifyOnEphemerisStatusOperation,
      `ed018e01${getHexByBinary(bits)}`,
      suc,
      failed,
    );
  },
  configPosStrategyOnStationary(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    MKSBInterfaceConfig.configMotionModePosStrategyOnStationary(strategy, suc, failed);
  },
  configReportIntervalOnStationary(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    MKSBInterfaceConfig.configMotionModeReportIntervalOnStationary(interval, suc, failed);
  },
  configMotionModeEvents(
    events: {
      notifyEventOnStart: boolean;
      fixOnStart: boolean;
      notifyEventInTrip: boolean;
      fixInTrip: boolean;
      notifyEventOnEnd: boolean;
      fixOnEnd: boolean;
      fixOnStationaryState: boolean;
    },
    suc?: SucBlock,
    failed?: FailedBlock,
  ) {
    const bits = `0${events.fixOnStationaryState ? '1' : '0'}${events.fixOnEnd ? '1' : '0'}${events.notifyEventOnEnd ? '1' : '0'}${events.fixInTrip ? '1' : '0'}${events.notifyEventInTrip ? '1' : '0'}${events.fixOnStart ? '1' : '0'}${events.notifyEventOnStart ? '1' : '0'}`;
    configData(
      TaskOperationID.mk_sb_taskConfigMotionModeEventsOperation,
      `ed014401${getHexByBinary(bits)}`,
      suc,
      failed,
    );
  },

};

export default MKSBInterfaceConfig;
export {passwordToHex} from './MKSBConfigSupport';
