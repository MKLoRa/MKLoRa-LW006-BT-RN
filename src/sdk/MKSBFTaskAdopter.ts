/**
 * MKSBFTaskAdopter — TypeScript port of MKSBTaskAdopter.m（结构对齐 MPTaskAdopter.ts）
 */

import {
  hexStringFromData,
  getDecimalWithHex,
  getDecimalStringWithHex,
  signedHexTurnString,
} from '../utils/BleHexUtils';
import {utf8Decode} from '../utils/base64';
import {TaskOperationID} from './TaskOperationID';
import {
  fetchIndicatorSettings,
  fetchTxPowerValueString,
  parseFilterMacList,
  parseTimingModeReportingTimePoint,
  parseOtherRelationship,
  parseOtherFilterConditionList,
} from './MKSBSKDDataAdopter';

export const mk_sb_totalNumKey = 'mk_sb_totalNumKey';
export const mk_sb_totalIndexKey = 'mk_sb_totalIndexKey';
export const mk_sb_contentKey = 'mk_sb_contentKey';

export type TaskParseResult =
  | {operationID: TaskOperationID; result: Record<string, unknown>}
  | {};

function normalizeUuid(uuid: string): string {
  return uuid.replace(/-/g, '').toUpperCase();
}

function hexSubstring(hex: string, start: number, length: number): string {
  return hex.substring(start, start + length);
}

function utf8StringFromData(data: Uint8Array, start: number): string {
  try {
    return utf8Decode(data, start);
  } catch {
    return '';
  }
}

function isValidStr(value: string | null | undefined): boolean {
  return typeof value === 'string' && value !== '';
}

function isValidArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

const HEX_BINARY_MAP: Record<string, string> = {
  '0': '0000', '1': '0001', '2': '0010', '3': '0011', '4': '0100', '5': '0101',
  '6': '0110', '7': '0111', '8': '1000', '9': '1001', A: '1010', a: '1010',
  B: '1011', b: '1011', C: '1100', c: '1100', D: '1101', d: '1101',
  E: '1110', e: '1110', F: '1111', f: '1111',
};

function binaryByHex(hex: string): string {
  if (!isValidStr(hex) || !/^[0-9A-Fa-f]+$/.test(hex)) {
    return '';
  }
  let normalized = hex;
  if (normalized.length % 2 !== 0) {
    normalized = '0'.repeat(2 - (normalized.length % 2)) + normalized;
  }
  let binaryString = '';
  for (let i = 0; i < normalized.length; i++) {
    binaryString += HEX_BINARY_MAP[normalized[i]] ?? '';
  }
  return binaryString;
}

function dataParserGetDataSuccess(
  returnData: Record<string, unknown> | null | undefined,
  operationID: TaskOperationID,
): TaskParseResult {
  if (!returnData) {
    return {};
  }
  return {operationID, result: returnData};
}

function parseCustomData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  const headerString = readString.substring(0, 2);
  if (headerString === 'ee') {
    return parsePacketData(readData);
  }
  if (headerString !== 'ed') {
    return {};
  }
  const dataLen = getDecimalWithHex(readString, 6, 2);
  const frameLen = dataLen + 4;
  if (readData.length < frameLen) {
    return {};
  }
  const frame = readData.subarray(0, frameLen);
  const frameHex = hexStringFromData(frame);
  const flag = frameHex.substring(2, 4);
  const cmd = frameHex.substring(4, 6);
  const content = frameHex.substring(8, 8 + dataLen * 2);
  if (flag === '00') {
    return parseCustomReadData(content, cmd, frame);
  }
  if (flag === '01' || flag === '02') {
    return parseCustomConfigData(content, cmd);
  }
  return {};
}

function parsePacketData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  const flag = readString.substring(2, 4);
  const cmd = readString.substring(4, 6);
  if (flag === '00') {
    const totalNum = getDecimalStringWithHex(readString, 6, 2);
    const index = getDecimalStringWithHex(readString, 8, 2);
    const len = getDecimalWithHex(readString, 10, 2);
    if (Number(index) >= Number(totalNum)) {
      return {};
    }
    let operationID = TaskOperationID.mk_sb_defaultTaskOperationID;
    const subData = readData.subarray(6, 6 + len);
    const resultDic: Record<string, unknown> = {
      [mk_sb_totalNumKey]: totalNum,
      [mk_sb_totalIndexKey]: index,
      [mk_sb_contentKey]: subData,
    };
    if (cmd === '58') {
      operationID = TaskOperationID.mk_sb_taskReadFilterAdvNameListOperation;
    }
    return dataParserGetDataSuccess(resultDic, operationID);
  }
  if (flag === '01') {
    let operationID = TaskOperationID.mk_sb_defaultTaskOperationID;
    const content = readString.substring(8, 10);
    const success = content === '01';
    if (cmd === '58') {
      operationID = TaskOperationID.mk_sb_taskConfigFilterAdvNameListOperation;
    }
    return dataParserGetDataSuccess({success}, operationID);
  }
  return {};
}

function parseCustomReadData(
  content: string,
  cmd: string,
  data: Uint8Array,
): TaskParseResult {
  let operationID = TaskOperationID.mk_sb_defaultTaskOperationID;
  let result: Record<string, unknown> = {};

      if (cmd === '01') {

      }else if (cmd === '14') {
          //读取时区
          result = {
              timeZone:signedHexTurnString(content),
          };
          operationID = TaskOperationID.mk_sb_taskReadTimeZoneOperation;
      }else if (cmd === '15') {
          //读取MAC地址
          const macAddress = `${hexSubstring(content, 0, 2)}:${hexSubstring(content, 2, 2)}:${hexSubstring(content, 4, 2)}:${hexSubstring(content, 6, 2)}:${hexSubstring(content, 8, 2)}:${hexSubstring(content, 10, 2)}`;
          result = {macAddress:macAddress.toUpperCase()};
          operationID = TaskOperationID.mk_sb_taskReadMacAddressOperation;
      }else if (cmd === '16') {
          //读取自检故障原因
  //        const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:content,
          };
          operationID = TaskOperationID.mk_sb_taskReadSelftestStatusOperation;
      }else if (cmd === '17') {
          //读取产测状态
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_sb_taskReadPCBAStatusOperation;
      }else if (cmd === '19') {
          //读取电池电压
          result = {
              voltage:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadBatteryVoltageOperation;
      }else if (cmd === '1b') {
          //读取工作模式
          const mode = getDecimalWithHex(content, 0, content.length);
          result = {
              mode: String(mode),
          };
          operationID = TaskOperationID.mk_sb_taskReadWorkModeOperation;
      }else if (cmd === '1c') {
          //读取关机信息上报
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_sb_taskReadShutdownPayloadStatusOperation;
      }else if (cmd === '1d') {
          //读取按键关机开关状态
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_sb_taskReadOffByButtonOperation;
      }else if (cmd === '1e') {
          //读取低电触发心跳开关状态
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_sb_taskReadLowPowerPayloadStatusOperation;
      }else if (cmd === '1f') {
          //读取低电百分比
          result = {
              prompt:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLowPowerPromptOperation;
      }else if (cmd === '20') {
          //读取设备心跳间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadHeartbeatIntervalOperation;
      }else if (cmd === '21') {
          //读取三轴唤醒条件
          const threshold = getDecimalStringWithHex(content, 0, 2);
          const duration = getDecimalStringWithHex(content, 2, 2);
          result = {
              threshold:threshold,
              duration:duration,
          };
          operationID = TaskOperationID.mk_sb_taskReadThreeAxisWakeupConditionsOperation;
      }else if (cmd === '22') {
          //读取运动检测判断
          const threshold = getDecimalStringWithHex(content, 0, 2);
          const duration = getDecimalStringWithHex(content, 2, 2);
          result = {
              threshold:threshold,
              duration:duration,
          };
          operationID = TaskOperationID.mk_sb_taskReadThreeAxisMotionParametersOperation;
      }else if (cmd === '23') {
          //读取蜂鸣器声效选择
          result = {
              buzzer:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadBuzzerSoundTypeOperation;
      }else if (cmd === '24') {
          //读取马达震动强度
          const value = getDecimalWithHex(content, 0, content.length);
          let intensity = '0';
          if (value >= 10 && value < 50) {
              intensity = '1';
          }else if (value >= 50 && value < 80) {
              intensity = '2';
          }else if (value >= 80) {
              intensity = '3';
          }
          result = {
              intensity:intensity,
          };
          operationID = TaskOperationID.mk_sb_taskReadVibrationIntensityOperation;
      }else if (cmd === '25') {
          //读取马达异常状态
          result = {
              state:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadMotorStateOperation;
      }else if (cmd === '27') {
          //读取指示灯功能
          const indicatorSettings = fetchIndicatorSettings(content);
          result = {
              indicatorSettings:indicatorSettings,
          };
          operationID = TaskOperationID.mk_sb_taskReadIndicatorSettingsOperation;
      }else if (cmd === '28') {
          //读取电池信息
          const workTimes = getDecimalStringWithHex(content, 0, 8);
          const advCount = getDecimalStringWithHex(content, 8, 8);
          const flashOperationCount = getDecimalStringWithHex(content, 16, 8);
          const axisWakeupTimes = getDecimalStringWithHex(content, 24, 8);
          const blePostionTimes = getDecimalStringWithHex(content, 32, 8);
          const wifiPostionTimes = getDecimalStringWithHex(content, 40, 8);
          const gpsPostionTimes = getDecimalStringWithHex(content, 48, 8);
          const loraSendCount = getDecimalStringWithHex(content, 56, 8);
          const loraPowerConsumption = getDecimalStringWithHex(content, 64, 8);

          result = {
              workTimes:workTimes,
              advCount:advCount,
              flashOperationCount:flashOperationCount,
              axisWakeupTimes:axisWakeupTimes,
              blePostionTimes:blePostionTimes,
              wifiPostionTimes:wifiPostionTimes,
              gpsPostionTimes:gpsPostionTimes,
              loraSendCount:loraSendCount,
              loraPowerConsumption:loraPowerConsumption,
          };
          operationID = TaskOperationID.mk_sb_taskReadBatteryInformationOperation;
      }else if (cmd === '2b') {
          //充电自动开机开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadAutoPowerOnOperation;
      }else if (cmd === '2c') {
          //读取硬件版本
          result = {
              type:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadHardwareTypeOperation;
      }else if (cmd === '30') {
          //读取密码开关
          const need = content === '01';
          result = {
              need:need
          };
          operationID = TaskOperationID.mk_sb_taskReadConnectationNeedPasswordOperation;
      }else if (cmd === '31') {
          //读取密码
          const password = utf8StringFromData(data, 4);
          result = {
              password:(isValidStr(password) ? password : ''),
          };
          operationID = TaskOperationID.mk_sb_taskReadPasswordOperation;
      }else if (cmd === '32') {
          //读取广播超时时长
          result = {
              timeout:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadBroadcastTimeoutOperation;
      }else if (cmd === '33') {
          //读取设备Tx Power
          const txPower = fetchTxPowerValueString(content);
          result = {txPower:txPower};
          operationID = TaskOperationID.mk_sb_taskReadTxPowerOperation;
      }else if (cmd === '34') {
          //读取设备广播名称
          const deviceName = utf8StringFromData(data, 4);
          result = {
              deviceName:(isValidStr(deviceName) ? deviceName : ''),
          };
          operationID = TaskOperationID.mk_sb_taskReadDeviceNameOperation;
      }else if (cmd === '35') {
          //读取广播间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadAdvIntervalOperation;
      }else if (cmd === '3f') {
          //读取待机模式定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadStandbyModePositioningStrategyOperation;
      }else if (cmd === '40') {
          //读取定期模式定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadPeriodicModePositioningStrategyOperation;
      }else if (cmd === '41') {
          //读取定期模式上报间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_sb_taskReadPeriodicModeReportIntervalOperation;
      }else if (cmd === '42') {
          //读取定时模式定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadTimingModePositioningStrategyOperation;
      }else if (cmd === '43') {
          //读取定时模式时间点
          const list = parseTimingModeReportingTimePoint(content);

          result = {
              pointList:list,
          };
          operationID = TaskOperationID.mk_sb_taskReadTimingModeReportingTimePointOperation;
      }else if (cmd === '44') {
          //读取运动模式事件
          const binaryHex = binaryByHex(content);

          const notifyEventOnStart = binaryHex.charAt(7) === '1';
          const fixOnStart = binaryHex.charAt(6) === '1';
          const notifyEventInTrip = binaryHex.charAt(5) === '1';
          const fixInTrip = binaryHex.charAt(4) === '1';
          const notifyEventOnEnd = binaryHex.charAt(3) === '1';
          const fixOnEnd = binaryHex.charAt(2) === '1';
          const fixOnStationaryState = binaryHex.charAt(1) === '1';
          result = {
              notifyEventOnStart:notifyEventOnStart,
              fixOnStart:fixOnStart,
              notifyEventInTrip:notifyEventInTrip,
              fixInTrip:fixInTrip,
              notifyEventOnEnd:notifyEventOnEnd,
              fixOnEnd:fixOnEnd,
              fixOnStationaryState:fixOnStationaryState,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModeEventsOperation;
      }else if (cmd === '45') {
          //读取运动开始定位上报次数
          const number = getDecimalStringWithHex(content, 0, content.length);
          result = {
              number:number,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModeNumberOfFixOnStartOperation;
      }else if (cmd === '46') {
          //读取运动开始定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModePosStrategyOnStartOperation;
      }else if (cmd === '47') {
          //读取运动中定位间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModeReportIntervalInTripOperation;
      }else if (cmd === '48') {
          //读取运动中定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModePosStrategyInTripOperation;
      }else if (cmd === '49') {
          //读取运动结束判断时间
          const time = getDecimalStringWithHex(content, 0, content.length);
          result = {
              time:time,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModeTripEndTimeoutOperation;
      }else if (cmd === '4a') {
          //读取运动结束判断时间
          const number = getDecimalStringWithHex(content, 0, content.length);
          result = {
              number:number,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModeNumberOfFixOnEndOperation;
      }else if (cmd === '4b') {
          //读取运动结束定位间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModeReportIntervalOnEndOperation;
      }else if (cmd === '4c') {
          //读取运动结束定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModePosStrategyOnEndOperation;
      }else if (cmd === '4d') {
          //读取静止状态下的定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModePosStrategyOnStationaryOperation;
      }else if (cmd === '4e') {
          //读取静止状态下的定位间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadMotionModeReportIntervalOnStationaryOperation;
      }else if (cmd === '50') {
          //读取蓝牙扫描phy选择
          const phyType = getDecimalStringWithHex(content, 0, content.length);
          result = {phyType:phyType};
          operationID = TaskOperationID.mk_sb_taskReadScanningPHYTypeOperation;
      }else if (cmd === '51') {
          //读取RSSI过滤规则
          result = {
              rssi: String(parseInt(signedHexTurnString(content), 10) || 0),
          };
          operationID = TaskOperationID.mk_sb_taskReadRssiFilterValueOperation;
      }else if (cmd === '52') {
          //读取广播内容过滤逻辑
          result = {
              relationship:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterRelationshipOperation;
      }else if (cmd === '53') {
          //读取精准过滤MAC开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByMacPreciseMatchOperation;
      }else if (cmd === '54') {
          //读取反向过滤MAC开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByMacReverseFilterOperation;
      }else if (cmd === '55') {
          //读取MAC过滤列表
          const macList = parseFilterMacList(content);
          result = {
              macList:(isValidArray(macList) ? macList : []),
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterMACAddressListOperation;
      }else if (cmd === '56') {
          //读取精准过滤Adv Name开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByAdvNamePreciseMatchOperation;
      }else if (cmd === '57') {
          //读取反向过滤Adv Name开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByAdvNameReverseFilterOperation;
      }else if (cmd === '59') {
          //读取过滤设备类型开关
          const iBeacon = hexSubstring(content, 0, 2) === '01';
          const uid = hexSubstring(content, 2, 2) === '01';
          const url = hexSubstring(content, 4, 2) === '01';
          const tlm = hexSubstring(content, 6, 2) === '01';
          const bxp_beacon = hexSubstring(content, 8, 2) === '01';
          const bxp_deviceInfo = hexSubstring(content, 10, 2) === '01';
          const bxp_acc = hexSubstring(content, 12, 2) === '01';
          const bxp_th = hexSubstring(content, 14, 2) === '01';
          const bxp_button = hexSubstring(content, 16, 2) === '01';
          const bxp_tag = hexSubstring(content, 18, 2) === '01';
          const pir = hexSubstring(content, 20, 2) === '01';
          const other = hexSubstring(content, 22, 2) === '01';
          result = {
              iBeacon:iBeacon,
              uid:uid,
              url:url,
              tlm:tlm,
              bxp_beacon:bxp_beacon,
              bxp_deviceInfo:bxp_deviceInfo,
              bxp_acc:bxp_acc,
              bxp_th:bxp_th,
              bxp_button:bxp_button,
              bxp_tag:bxp_tag,
              pir:pir,
              other:other
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterTypeStatusOperation;
      }else if (cmd === '5a') {
          //读取iBeacon类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBeaconStatusOperation;
      }else if (cmd === '5b') {
          //读取iBeacon类型过滤的Major范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBeaconMajorRangeOperation;
      }else if (cmd === '5c') {
          //读取iBeacon类型过滤的Minor范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBeaconMinorRangeOperation;
      }else if (cmd === '5d') {
          //读取iBeacon类型过滤的UUID
          result = {
              uuid:content,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBeaconUUIDOperation;
      }else if (cmd === '5e') {
          //读取UID类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByUIDStatusOperation;
      }else if (cmd === '5f') {
          //读取UID类型过滤的Namespace ID
          result = {
              namespaceID:content,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByUIDNamespaceIDOperation;
      }else if (cmd === '60') {
          //读取UID类型过滤的Instance ID
          result = {
              instanceID:content,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByUIDInstanceIDOperation;
      }else if (cmd === '61') {
          //读取URL类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByURLStatusOperation;
      }else if (cmd === '62') {
          //读取URL类型过滤内容
          let url = '';
          if (content.length > 0) {
              url = utf8StringFromData(data, 4);
          }
          result = {
              url:(isValidStr(url) ? url : ''),
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByURLContentOperation;
      }else if (cmd === '63') {
          //读取TLM类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByTLMStatusOperation;
      }else if (cmd === '64') {
          //读取TLM过滤数据类型
          const version = getDecimalStringWithHex(content, 0, content.length);
          result = {
              version:version
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByTLMVersionOperation;
      }else if (cmd === '65') {
          //读取BXP-iBeacon类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBXPBeaconStatusOperation;
      }else if (cmd === '66') {
          //读取BXP-iBeacon类型过滤的Major范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBXPBeaconMajorRangeOperation;
      }else if (cmd === '67') {
          //读取iBeacon类型过滤的Minor范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBXPBeaconMinorRangeOperation;
      }else if (cmd === '68') {
          //读取iBeacon类型过滤的UUID
          result = {
              uuid:content,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBXPBeaconUUIDOperation;
      }else if (cmd === '6c') {
          //读取BXP-Button过滤条件开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadBXPButtonFilterStatusOperation;
      }else if (cmd === '6d') {
          //读取BXP-Button报警过滤开关
          const singlePresse = hexSubstring(content, 0, 2) === '01';
          const doublePresse = hexSubstring(content, 2, 2) === '01';
          const longPresse = hexSubstring(content, 4, 2) === '01';
          const abnormal = hexSubstring(content, 6, 2) === '01';
          result = {
              singlePresse:singlePresse,
              doublePresse:doublePresse,
              longPresse:longPresse,
              abnormal:abnormal,
          };
          operationID = TaskOperationID.mk_sb_taskReadBXPButtonAlarmFilterStatusOperation;
      }else if (cmd === '6e') {
          //读取BXP-TagID类型开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByBXPTagIDStatusOperation;
      }else if (cmd === '6f') {
          //读取BXP-TagID类型精准过滤tagID开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadPreciseMatchTagIDStatusOperation;
      }else if (cmd === '70') {
          //读取读取BXP-TagID类型反向过滤tagID开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadReverseFilterTagIDStatusOperation;
      }else if (cmd === '71') {
          //读取BXP-TagID过滤规则
          const tagIDList = parseFilterMacList(content);
          result = {
              tagIDList:(isValidArray(tagIDList) ? tagIDList : []),
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterBXPTagIDListOperation;
      }else if (cmd === '72') {
          //读取PIR过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByPirStatusOperation;
      }else if (cmd === '73') {
          //读取PIR设备过滤sensor_detection_status
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByPirDetectionStatusOperation;
      }else if (cmd === '74') {
          //读取PIR设备过滤sensor_sensitivity
          const sensitivity = getDecimalStringWithHex(content, 0, content.length);
          result = {
              sensitivity:sensitivity,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByPirSensorSensitivityOperation;
      }else if (cmd === '75') {
          //读取PIR设备过滤door_status
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByPirDoorStatusOperation;
      }else if (cmd === '76') {
          //读取PIR设备过滤delay_response_status
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByPirDelayResponseStatusOperation;
      }else if (cmd === '77') {
          //读取PIR设备Major过滤范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByPirMajorRangeOperation;
      }else if (cmd === '78') {
          //读取PIR设备Minor过滤范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByPirMinorRangeOperation;
      }else if (cmd === '79') {
          //读取Other过滤条件开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByOtherStatusOperation;
      }else if (cmd === '7a') {
          //读取Other过滤条件的逻辑关系
          const relationship = parseOtherRelationship(content);
          result = {
              relationship:relationship,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByOtherRelationshipOperation;
      }else if (cmd === '7b') {
          //读取Other的过滤条件列表
          const conditionList = parseOtherFilterConditionList(content);
          result = {
              conditionList:conditionList,
          };
          operationID = TaskOperationID.mk_sb_taskReadFilterByOtherConditionsOperation;
      }else if (cmd === '7d') {
          //读取WIFI定位数据格式
          result = {
              dataType:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadWifiDataTypeOperation;
      }else if (cmd === '7e') {
          //读取WIFI定位机制
          result = {
              mechanism:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadWifiFixMechanismOperation;
      }else if (cmd === '7f') {
          //读取WIFI定位超时时间
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadWifiPositioningTimeoutOperation;
      }else if (cmd === '80') {
          //读取WIFI定位成功BSSID数量
          result = {
              number:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadWifiNumberOfBSSIDOperation;
      }else if (cmd === '81') {
          //读取蓝牙定位机制选择
          result = {
              priority:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadBluetoothFixMechanismOperation;
      }else if (cmd === '82') {
          //读取蓝牙定位超时时间
          result = {
              timeout:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadBlePositioningTimeoutOperation;
      }else if (cmd === '83') {
          //读取蓝牙定位MAC数量
          result = {
              number:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadBlePositioningNumberOfMacOperation;
      }else if (cmd === '84') {
          //读取GPS选择
          result = {
              type:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadGPSPositioningOperation;
      }else if (cmd === '8f') {
          //读取离线定位功能开关状态
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_sb_taskReadOfflineFixStatusOperation;
      }else if (cmd === '85') {
          //读取GPS极限上传模式
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadLCGpsExtrmeModeStatusOperation;
      }else if (cmd === '86') {
          //读取GPS定位超时时间(L76C)
          result = {
              timeout:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLCPositioningTimeoutOperation;
      }else if (cmd === '87') {
          //读取GPS定位超时时间(L76C)
          result = {
              pdop:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLCPDOPOperation;
      }else if (cmd === '88') {
          //读取GPS定位数据格式(LR1110)
          result = {
              dataType:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLRGPSDataTypeOperation;
      }else if (cmd === '89') {
          //读取GPS定位超时时间(LR1110)
          result = {
              timeout:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLRPositioningTimeoutOperation;
      }else if (cmd === '8a') {
          //读取GPS定位超时时间(LR1110)
          result = {
              number:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLRStatelliteThresholdOperation;
      }else if (cmd === '8b') {
          //读取定位系统(LR1110)
          result = {
              type:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLRPositioningSystemOperation;
      }else if (cmd === '8c') {
          //读取定位方式选择(LR1110)
          const isOn = content === '00';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadLRAutonomousAidingOperation;
      }else if (cmd === '8d') {
          //读取定位方式选择(LR1110)
          const latitude = signedHexTurnString(hexSubstring(content, 0, 8));
          const longitude = signedHexTurnString(hexSubstring(content, 8, 8));
          result = {
              latitude: String(latitude),
              longitude: String(longitude)
          };
          operationID = TaskOperationID.mk_sb_taskReadLRLatitudeLongitudeOperation;
      }else if (cmd === '8e') {
          //读取星历开始更新事件开关(LR1110)
          const binary = binaryByHex(content);
          const start = binary.charAt(7) === '1';
          const end = binary.charAt(6) === '1';
          result = {
              start:start,
              end:end
          };
          operationID = TaskOperationID.mk_sb_taskReadLRNotifyOnEphemerisStatusOperation;
      }else if (cmd === '90') {
          //读取LoRaWAN网络状态
          result = {
              status:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanNetworkStatusOperation;
      }else if (cmd === '91') {
          //读取LoRaWAN频段
          result = {
              region:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanRegionOperation;
      }else if (cmd === '92') {
          //读取LoRaWAN入网类型
          result = {
              modem:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanModemOperation;
      }else if (cmd === '93') {
          //读取LoRaWAN DEVEUI
          result = {
              devEUI:content,
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanDEVEUIOperation;
      }else if (cmd === '94') {
          //读取LoRaWAN APPEUI
          result = {
              appEUI:content
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanAPPEUIOperation;
      }else if (cmd === '95') {
          //读取LoRaWAN APPKEY
          result = {
              appKey:content
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanAPPKEYOperation;
      }else if (cmd === '96') {
          //读取LoRaWAN DEVADDR
          result = {
              devAddr:content
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanDEVADDROperation;
      }else if (cmd === '97') {
          //读取LoRaWAN APPSKEY
          result = {
              appSkey:content
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanAPPSKEYOperation;
      }else if (cmd === '98') {
          //读取LoRaWAN nwkSkey
          result = {
              nwkSkey:content
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanNWKSKEYOperation;
      }else if (cmd === '99') {
          //读取LoRaWAN CH
          result = {
              CHL:getDecimalStringWithHex(content, 0, 2),
              CHH:getDecimalStringWithHex(content, 2, 2)
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanCHOperation;
      }else if (cmd === '9a') {
          //读取LoRaWAN DR
          result = {
              DR:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanDROperation;
      }else if (cmd === '9b') {
          //读取LoRaWAN 数据发送策略
          const isOn = hexSubstring(content, 0, 2) === '01';
          const transmissions = getDecimalStringWithHex(content, 2, 2);
          const DRL = getDecimalStringWithHex(content, 4, 2);
          const DRH = getDecimalStringWithHex(content, 6, 2);
          result = {
              isOn:isOn,
              transmissions:transmissions,
              DRL:DRL,
              DRH:DRH,
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanUplinkStrategyOperation;
      }else if (cmd === '9c') {
          //读取LoRaWAN duty cycle
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanDutyCycleStatusOperation;
      }else if (cmd === '9d') {
          //读取ADR_ACK_LIMIT
          result = {
              value:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanADRACKLimitOperation;
      }else if (cmd === '9e') {
          //读取ADR_ACK_DELAY
          result = {
              value:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanADRACKDelayOperation;
      }else if (cmd === '9f') {
          //读取LoRaWAN devtime指令同步间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanDevTimeSyncIntervalOperation;
      }else if (cmd === 'a0') {
          //读取LoRaWAN LinkCheckReq指令间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadLorawanNetworkCheckIntervalOperation;
      }else if (cmd === 'a1') {
          //读取设备信息包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_sb_taskReadDeviceInfoPayloadDataOperation;
      }else if (cmd === 'a2') {
          //读取心跳数据包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_sb_taskReadHeartbeatPayloadDataOperation;
      }else if (cmd === 'a3') {
          //读取低电状态数据包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_sb_taskReadLowPowerPayloadDataOperation;
      }else if (cmd === 'a4') {
          //读取事件信息包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_sb_taskReadEventPayloadDataOperation;
      }else if (cmd === 'a5') {
          //读取GPS极限定位数据包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_sb_taskReadGPSLimitPayloadDataOperation;
      }else if (cmd === 'a6') {
          //读取定位数据包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_sb_taskReadPositioningPayloadDataOperation;
      }else if (cmd === 'b0') {
          //读取下行请求定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadDownlinkPositioningStrategyOperation;
      }else if (cmd === 'b1') {
          //读取闲置功能使能
          const binary = binaryByHex(content);
          const detection = binary.charAt(7) === '1';
          const start = binary.charAt(6) === '1';
          const end = binary.charAt(5) === '1';
          result = {
              detection:detection,
              start:start,
              end:end
          };
          operationID = TaskOperationID.mk_sb_taskReadManDownDetectionOperation;
      }else if (cmd === 'b2') {
          //读取下行请求定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadManDownPositioningStrategyOperation;
      }else if (cmd === 'b3') {
          //读取ManDown检测超时时间
          result = {
              timeout:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadManDownDetectionTimeoutOperation;
      }else if (cmd === 'b4') {
          //读取ManDown定位数据上报间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadManDownReportIntervalOperation;
      }else if (cmd === 'b5') {
          //读取报警类型选择
          result = {
              type:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadAlarmTypeOperation;
      }else if (cmd === 'b6') {
          //读取退出报警按键时长
          result = {
              time:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadExitAlarmTypeTimeOperation;
      }else if (cmd === 'b7') {
          //读取Alert报警触发按键模式
          result = {
              mode:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadAlertAlarmTriggerModeOperation;
      }else if (cmd === 'b8') {
          //读取Alert报警定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadAlertAlarmPositioningStrategyOperation;
      }else if (cmd === 'b9') {
          //读取Alert报警事件通知
          const binary = binaryByHex(content);
          const start = binary.charAt(7) === '1';
          const end = binary.charAt(6) === '1';
          result = {
              start:start,
              end:end
          };
          operationID = TaskOperationID.mk_sb_taskReadAlertAlarmNotifyStatusOperation;
      }else if (cmd === 'ba') {
          //读取SOS报警触发按键模式
          result = {
              mode:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadSosAlarmTriggerModeOperation;
      }else if (cmd === 'bb') {
          //读取SOS报警定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_sb_taskReadSosAlarmPositioningStrategyOperation;
      }else if (cmd === 'bc') {
          //读取SOS报警数据上报时间间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_sb_taskReadSosAlarmReportIntervalOperation;
      }else if (cmd === 'bd') {
          //读取SOS报警事件通知
          const binary = binaryByHex(content);
          const start = binary.charAt(7) === '1';
          const end = binary.charAt(6) === '1';
          result = {
              start:start,
              end:end
          };
          operationID = TaskOperationID.mk_sb_taskReadSosAlarmNotifyStatusOperation;
      }else if (cmd === 'd0') {
          //读取室外蓝牙定位上报间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadOutdoorBLEReportIntervalOperation;
      }else if (cmd === 'd1') {
          //读取室外GPS定位上报间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_sb_taskReadOutdoorGPSReportIntervalOperation;
      }

  return dataParserGetDataSuccess(result, operationID);
}

function parseCustomConfigData(content: string, cmd: string): TaskParseResult {
  if (!content) {
    return {};
  }
  let operationID = TaskOperationID.mk_sb_defaultTaskOperationID;
  const success = content === '01';

      if (cmd === '01') {
          //
      }else if (cmd === '10') {
          //关机
          operationID = TaskOperationID.mk_sb_taskPowerOffOperation;
      }else if (cmd === '11') {
          //配置LoRaWAN 入网
          operationID = TaskOperationID.mk_sb_taskRestartDeviceOperation;
      }else if (cmd === '12') {
          //恢复出厂设置
          operationID = TaskOperationID.mk_sb_taskFactoryResetOperation;
      }else if (cmd === '13') {
          //配置时间戳
          operationID = TaskOperationID.mk_sb_taskConfigDeviceTimeOperation;
      }else if (cmd === '14') {
          //配置时区
          operationID = TaskOperationID.mk_sb_taskConfigTimeZoneOperation;
      }else if (cmd === '1b') {
          //配置工作模式
          operationID = TaskOperationID.mk_sb_taskConfigWorkModeOperation;
      }else if (cmd === '1c') {
          //配置关机信息上报状态
          operationID = TaskOperationID.mk_sb_taskConfigShutdownPayloadStatusOperation;
      }else if (cmd === '1d') {
          //配置按键关机开关状态
          operationID = TaskOperationID.mk_sb_taskConfigOFFByButtonOperation;
      }else if (cmd === '1e') {
          //配置低电触发心跳开关状态
          operationID = TaskOperationID.mk_sb_taskConfigLowPowerPayloadStatusOperation;
      }else if (cmd === '1f') {
          //配置低电百分比
          operationID = TaskOperationID.mk_sb_taskConfigLowPowerPromptOperation;
      }else if (cmd === '20') {
          //配置设备心跳间隔
          operationID = TaskOperationID.mk_sb_taskConfigHeartbeatIntervalOperation;
      }else if (cmd === '21') {
          //配置三轴唤醒条件
          operationID = TaskOperationID.mk_sb_taskConfigThreeAxisWakeupConditionsOperation;
      }else if (cmd === '22') {
          //配置运动检测判断
          operationID = TaskOperationID.mk_sb_taskConfigThreeAxisMotionParametersOperation;
      }else if (cmd === '23') {
          //配置蜂鸣器声效选择
          operationID = TaskOperationID.mk_sb_taskConfigBuzzerSoundTypeOperation;
      }else if (cmd === '24') {
          //配置马达震动强度
          operationID = TaskOperationID.mk_sb_taskConfigVibrationIntensityOperation;
      }else if (cmd === '26') {
          //清除马达异常状态
          operationID = TaskOperationID.mk_sb_taskResetMotorStateOperation;
      }else if (cmd === '27') {
          //配置指示灯开关状态
          operationID = TaskOperationID.mk_sb_taskConfigIndicatorSettingsOperation;
      }else if (cmd === '29') {
          //清除电池电量数据
          operationID = TaskOperationID.mk_sb_taskBatteryResetOperation;
      }else if (cmd === '2b') {
          //配置充电自动开机开关
          operationID = TaskOperationID.mk_sb_taskConfigAutoPowerOnOperation;
      }else if (cmd === '30') {
          //配置是否需要连接密码
          operationID = TaskOperationID.mk_sb_taskConfigNeedPasswordOperation;
      }else if (cmd === '31') {
          //配置连接密码
          operationID = TaskOperationID.mk_sb_taskConfigPasswordOperation;
      }else if (cmd === '32') {
          //配置蓝牙广播超时时间
          operationID = TaskOperationID.mk_sb_taskConfigBroadcastTimeoutOperation;
      }else if (cmd === '33') {
          //配置蓝牙TX Power
          operationID = TaskOperationID.mk_sb_taskConfigTxPowerOperation;
      }else if (cmd === '34') {
          //配置蓝牙广播名称
          operationID = TaskOperationID.mk_sb_taskConfigDeviceNameOperation;
      }else if (cmd === '35') {
          //配置蓝牙广播间隔
          operationID = TaskOperationID.mk_sb_taskConfigAdvIntervalOperation;
      }else if (cmd === '3f') {
          //配置待机模式定位策略
          operationID = TaskOperationID.mk_sb_taskConfigStandbyModePositioningStrategyOperation;
      }else if (cmd === '40') {
          //设置定期模式定位策略
          operationID = TaskOperationID.mk_sb_taskConfigPeriodicModePositioningStrategyOperation;
      }else if (cmd === '41') {
          //设置定期模式上报间隔
          operationID = TaskOperationID.mk_sb_taskConfigPeriodicModeReportIntervalOperation;
      }else if (cmd === '42') {
          //设置定时模式定位策略
          operationID = TaskOperationID.mk_sb_taskConfigTimingModePositioningStrategyOperation;
      }else if (cmd === '43') {
          //设置定时模式时间点
          operationID = TaskOperationID.mk_sb_taskConfigTimingModeReportingTimePointOperation;
      }else if (cmd === '44') {
          //设置运动模式事件
          operationID = TaskOperationID.mk_sb_taskConfigMotionModeEventsOperation;
      }else if (cmd === '45') {
          //设置运动开始定位上报次数
          operationID = TaskOperationID.mk_sb_taskConfigMotionModeNumberOfFixOnStartOperation;
      }else if (cmd === '46') {
          //设置运动开始定位策略
          operationID = TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnStartOperation;
      }else if (cmd === '47') {
          //设置运动中定位间隔
          operationID = TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalInTripOperation;
      }else if (cmd === '48') {
          //设置运动中定位策略
          operationID = TaskOperationID.mk_sb_taskConfigMotionModePosStrategyInTripOperation;
      }else if (cmd === '49') {
          //设置运动结束判断时间
          operationID = TaskOperationID.mk_sb_taskConfigMotionModeTripEndTimeoutOperation;
      }else if (cmd === '4a') {
          //设置运动结束定位次数
          operationID = TaskOperationID.mk_sb_taskConfigMotionModeNumberOfFixOnEndOperation;
      }else if (cmd === '4b') {
          //设置运动结束定位间隔
          operationID = TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalOnEndOperation;
      }else if (cmd === '4c') {
          //设置运动结束定位策略
          operationID = TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnEndOperation;
      }else if (cmd === '4d') {
          //配置静止状态下的定位策略
          operationID = TaskOperationID.mk_sb_taskConfigMotionModePosStrategyOnStationaryOperation;
      }else if (cmd === '4e') {
          //配置静止状态下的定位间隔
          operationID = TaskOperationID.mk_sb_taskConfigMotionModeReportIntervalOnStationaryOperation;
      }else if (cmd === '50') {
          //配置蓝牙扫描PHY选择
          operationID = TaskOperationID.mk_sb_taskConfigScanningPHYTypeOperation;
      }else if (cmd === '51') {
          //配置rssi过滤规则
          operationID = TaskOperationID.mk_sb_taskConfigRssiFilterValueOperation;
      }else if (cmd === '52') {
          //配置广播内容过滤逻辑
          operationID = TaskOperationID.mk_sb_taskConfigFilterRelationshipOperation;
      }else if (cmd === '53') {
          //配置精准过滤MAC开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByMacPreciseMatchOperation;
      }else if (cmd === '54') {
          //配置反向过滤MAC开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByMacReverseFilterOperation;
      }else if (cmd === '55') {
          //配置MAC过滤规则
          operationID = TaskOperationID.mk_sb_taskConfigFilterMACAddressListOperation;
      }else if (cmd === '56') {
          //配置精准过滤Adv Name开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByAdvNamePreciseMatchOperation;
      }else if (cmd === '57') {
          //配置反向过滤Adv Name开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByAdvNameReverseFilterOperation;
      }else if (cmd === '5a') {
          //配置iBeacon类型过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBeaconStatusOperation;
      }else if (cmd === '5b') {
          //配置iBeacon类型过滤Major范围
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBeaconMajorOperation;
      }else if (cmd === '5c') {
          //配置iBeacon类型过滤Minor范围
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBeaconMinorOperation;
      }else if (cmd === '5d') {
          //配置iBeacon类型过滤UUID
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBeaconUUIDOperation;
      }else if (cmd === '5e') {
          //配置UID类型过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByUIDStatusOperation;
      }else if (cmd === '5f') {
          //配置UID类型过滤Namespace ID.
          operationID = TaskOperationID.mk_sb_taskConfigFilterByUIDNamespaceIDOperation;
      }else if (cmd === '60') {
          //配置UID类型过滤Instace ID.
          operationID = TaskOperationID.mk_sb_taskConfigFilterByUIDInstanceIDOperation;
      }else if (cmd === '61') {
          //配置URL类型过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByURLStatusOperation;
      }else if (cmd === '62') {
          //配置URL类型过滤的内容
          operationID = TaskOperationID.mk_sb_taskConfigFilterByURLContentOperation;
      }else if (cmd === '63') {
          //配置TLM类型开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByTLMStatusOperation;
      }else if (cmd === '64') {
          //配置TLM过滤数据类型
          operationID = TaskOperationID.mk_sb_taskConfigFilterByTLMVersionOperation;
      }else if (cmd === '65') {
          //配置BXP-iBeacon类型过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconStatusOperation;
      }else if (cmd === '66') {
          //配置BXP-iBeacon类型过滤Major范围
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconMajorOperation;
      }else if (cmd === '67') {
          //配置BXP-iBeacon类型过滤Minor范围
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconMinorOperation;
      }else if (cmd === '68') {
          //配置BXP-iBeacon类型过滤UUID
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBXPBeaconUUIDOperation;
      }else if (cmd === '69') {
          //配置BXP-DeviceInfo过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBXPDeviceInfoStatusOperation;
      }else if (cmd === '6a') {
          //配置BeaconX Pro-ACC设备过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigBXPAccFilterStatusOperation;
      }else if (cmd === '6b') {
          //配置BeaconX Pro-TH设备过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigBXPTHFilterStatusOperation;
      }else if (cmd === '6c') {
          //配置BXP-Button过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBXPButtonStatusOperation;
      }else if (cmd === '6d') {
          //配置BXP-Button类型过滤内容
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBXPButtonAlarmStatusOperation;
      }else if (cmd === '6e') {
          //配置BXP-TagID类型过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByBXPTagIDStatusOperation;
      }else if (cmd === '6f') {
          //配置BXP-TagID类型精准过滤Tag-ID开关
          operationID = TaskOperationID.mk_sb_taskConfigPreciseMatchTagIDStatusOperation;
      }else if (cmd === '70') {
          //配置BXP-TagID类型反向过滤Tag-ID开关
          operationID = TaskOperationID.mk_sb_taskConfigReverseFilterTagIDStatusOperation;
      }else if (cmd === '71') {
          //配置BXP-TagID过滤规则
          operationID = TaskOperationID.mk_sb_taskConfigFilterBXPTagIDListOperation;
      }else if (cmd === '72') {
          //配置PIR设备过滤开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByPirStatusOperation;
      }else if (cmd === '73') {
          //配置PIR设备过滤sensor_detection_status
          operationID = TaskOperationID.mk_sb_taskConfigFilterByPirDetectionStatusOperation;
      }else if (cmd === '74') {
          //配置PIR设备过滤sensor_sensitivity
          operationID = TaskOperationID.mk_sb_taskConfigFilterByPirSensorSensitivityOperation;
      }else if (cmd === '75') {
          //配置PIR设备过滤door_status
          operationID = TaskOperationID.mk_sb_taskConfigFilterByPirDoorStatusOperation;
      }else if (cmd === '76') {
          //配置PIR设备过滤delay_response_status
          operationID = TaskOperationID.mk_sb_taskConfigFilterByPirDelayResponseStatusOperation;
      }else if (cmd === '77') {
          //配置PIR设备Major过滤范围
          operationID = TaskOperationID.mk_sb_taskConfigFilterByPirMajorOperation;
      }else if (cmd === '78') {
          //配置PIR设备Minor过滤范围
          operationID = TaskOperationID.mk_sb_taskConfigFilterByPirMinorOperation;
      }else if (cmd === '79') {
          //配置Other过滤关系开关
          operationID = TaskOperationID.mk_sb_taskConfigFilterByOtherStatusOperation;
      }else if (cmd === '7a') {
          //配置Other过滤条件逻辑关系
          operationID = TaskOperationID.mk_sb_taskConfigFilterByOtherRelationshipOperation;
      }else if (cmd === '7b') {
          //配置Other过滤条件列表
          operationID = TaskOperationID.mk_sb_taskConfigFilterByOtherConditionsOperation;
      }else if (cmd === '7d') {
          //配置WIFI定位数据格式
          operationID = TaskOperationID.mk_sb_taskConfigWifiDataTypeOperation;
      }else if (cmd === '7e') {
          //配置wifi定位机制
          operationID = TaskOperationID.mk_sb_taskConfigWifiFixMechanismOperation;
      }else if (cmd === '7f') {
          //配置WIFI扫描超时时间
          operationID = TaskOperationID.mk_sb_taskConfigWifiPositioningTimeoutOperation;
      }else if (cmd === '80') {
          //配置WIFI定位成功BSSID数量
          operationID = TaskOperationID.mk_sb_taskConfigWifiNumberOfBSSIDOperation;
      }else if (cmd === '81') {
          //配置蓝牙定位机制
          operationID = TaskOperationID.mk_sb_taskConfigBluetoothFixMechanismOperation;
      }else if (cmd === '82') {
          //配置蓝牙定位超时时间
          operationID = TaskOperationID.mk_sb_taskConfigBlePositioningTimeoutOperation;
      }else if (cmd === '83') {
          //配置蓝牙定位mac数量
          operationID = TaskOperationID.mk_sb_taskConfigBlePositioningNumberOfMacOperation;
      }else if (cmd === '84') {
          //配置GPS选择
          operationID = TaskOperationID.mk_sb_taskConfigGPSPositioningOperation;
      }else if (cmd === '8f') {
          //配置离线定位功能开关
          operationID = TaskOperationID.mk_sb_taskConfigOfflineFixOperation;
      }else if (cmd === '85') {
          //配置GPS极限上传模式(L76C)
          operationID = TaskOperationID.mk_sb_taskConfigLCGpsExtrmeModeStatusOperation;
      }else if (cmd === '86') {
          //配置GPS定位超时时间(L76C)
          operationID = TaskOperationID.mk_sb_taskConfigLCPositioningTimeoutOperation;
      }else if (cmd === '87') {
          //配置PDOP(L76C)
          operationID = TaskOperationID.mk_sb_taskConfigLCPDOPOperation;
      }else if (cmd === '88') {
          //配置GPS定位数据格式(LR1110)
          operationID = TaskOperationID.mk_sb_taskConfigLRGPSDataTypeOperation;
      }else if (cmd === '89') {
          //配置GPS定位超时时间(LR1110)
          operationID = TaskOperationID.mk_sb_taskConfigLRPositioningTimeoutOperation;
      }else if (cmd === '8a') {
          //配置GPS搜星数量(LR1110)
          operationID = TaskOperationID.mk_sb_taskConfigLRStatelliteThresholdOperation;
      }else if (cmd === '8b') {
          //配置GPS定位星座(LR1110)
          operationID = TaskOperationID.mk_sb_taskConfigLRPositioningSystemOperation;
      }else if (cmd === '8c') {
          //配置定位方式选择(LR1110)
          operationID = TaskOperationID.mk_sb_taskConfigLRAutonomousAidingOperation;
      }else if (cmd === '8d') {
          //配置辅助定位经纬度(LR1110)
          operationID = TaskOperationID.mk_sb_taskConfigLRLatitudeLongitudeOperation;
      }else if (cmd === '8e') {
          //配置星历开始更新事件开关(LR1110)
          operationID = TaskOperationID.mk_sb_taskConfigLRNotifyOnEphemerisStatusOperation;
      }else if (cmd === '91') {
          //配置LoRaWAN频段
          operationID = TaskOperationID.mk_sb_taskConfigRegionOperation;
      }else if (cmd === '92') {
          //配置LoRaWAN入网类型
          operationID = TaskOperationID.mk_sb_taskConfigModemOperation;
      }else if (cmd === '93') {
          //配置LoRaWAN DEVEUI
          operationID = TaskOperationID.mk_sb_taskConfigDEVEUIOperation;
      }else if (cmd === '94') {
          //配置LoRaWAN APPEUI
          operationID = TaskOperationID.mk_sb_taskConfigAPPEUIOperation;
      }else if (cmd === '95') {
          //配置LoRaWAN APPKEY
          operationID = TaskOperationID.mk_sb_taskConfigAPPKEYOperation;
      }else if (cmd === '96') {
          //配置LoRaWAN DEVADDR
          operationID = TaskOperationID.mk_sb_taskConfigDEVADDROperation;
      }else if (cmd === '97') {
          //配置LoRaWAN APPSKEY
          operationID = TaskOperationID.mk_sb_taskConfigAPPSKEYOperation;
      }else if (cmd === '98') {
          //配置LoRaWAN nwkSkey
          operationID = TaskOperationID.mk_sb_taskConfigNWKSKEYOperation;
      }else if (cmd === '99') {
          //配置LoRaWAN CH
          operationID = TaskOperationID.mk_sb_taskConfigCHValueOperation;
      }else if (cmd === '9a') {
          //配置LoRaWAN DR
          operationID = TaskOperationID.mk_sb_taskConfigDRValueOperation;
      }else if (cmd === '9b') {
          //配置LoRaWAN 数据发送策略
          operationID = TaskOperationID.mk_sb_taskConfigUplinkStrategyOperation;
      }else if (cmd === '9c') {
          //配置LoRaWAN duty cycle
          operationID = TaskOperationID.mk_sb_taskConfigDutyCycleStatusOperation;
      }else if (cmd === '9d') {
          //配置ADR_ACK_LIMIT
          operationID = TaskOperationID.mk_sb_taskConfigLorawanADRACKLimitOperation;
      }else if (cmd === '9e') {
          //配置ADR_ACK_DELAY
          operationID = TaskOperationID.mk_sb_taskConfigLorawanADRACKDelayOperation;
      }else if (cmd === '9f') {
          //配置LoRaWAN devtime指令同步间隔
          operationID = TaskOperationID.mk_sb_taskConfigTimeSyncIntervalOperation;
      }else if (cmd === 'a0') {
          //配置LoRaWAN LinkCheckReq指令间隔
          operationID = TaskOperationID.mk_sb_taskConfigNetworkCheckIntervalOperation;
      }else if (cmd === 'a1') {
          //配置设备信息包上行参数
          operationID = TaskOperationID.mk_sb_taskConfigDeviceInfoPayloadOperation;
      }else if (cmd === 'a2') {
          //配置心跳数据包上行参数
          operationID = TaskOperationID.mk_sb_taskConfigHeartbeatPayloadOperation;
      }else if (cmd === 'a3') {
          //配置低电状态数据包上行参数
          operationID = TaskOperationID.mk_sb_taskConfigLowPowerPayloadOperation;
      }else if (cmd === 'a4') {
          //配置事件信息包上行参数
          operationID = TaskOperationID.mk_sb_taskConfigEventPayloadOperation;
      }else if (cmd === 'a5') {
          //配置GPS极限定位数据包上行参数
          operationID = TaskOperationID.mk_sb_taskConfigGPSLimitPayloadOperation;
      }else if (cmd === 'a6') {
          //配置定位数据包上行参数
          operationID = TaskOperationID.mk_sb_taskConfigPositioningPayloadOperation;
      }else if (cmd === 'b0') {
          //配置下行请求定位策略
          operationID = TaskOperationID.mk_sb_taskConfigDownlinkPositioningStrategyOperation;
      }else if (cmd === 'b1') {
          //配置闲置功能使能
          operationID = TaskOperationID.mk_sb_taskConfigManDownDetectionStatusOperation;
      }else if (cmd === 'b2') {
          //配置ManDown定位策略
          operationID = TaskOperationID.mk_sb_taskConfigManDownPositioningStrategyOperation;
      }else if (cmd === 'b3') {
          //配置ManDown检测超时时间
          operationID = TaskOperationID.mk_sb_taskConfigManDownDetectionTimeoutOperation;
      }else if (cmd === 'b4') {
          //配置ManDown定位数据上报间隔
          operationID = TaskOperationID.mk_sb_taskConfigManDownReportIntervalOperation;
      }else if (cmd === 'b5') {
          //配置报警类型选择
          operationID = TaskOperationID.mk_sb_taskConfigAlarmTypeOperation;
      }else if (cmd === 'b6') {
          //配置退出报警按键
          operationID = TaskOperationID.mk_sb_taskConfigExitAlarmTypeTimeOperation;
      }else if (cmd === 'b7') {
          //配置Alert报警触发按键模式
          operationID = TaskOperationID.mk_sb_taskConfigAlertAlarmTriggerModeOperation;
      }else if (cmd === 'b8') {
          //配置Alert报警定位策略
          operationID = TaskOperationID.mk_sb_taskConfigAlertAlarmPositioningStrategyOperation;
      }else if (cmd === 'b9') {
          //配置Alert报警事件通知
          operationID = TaskOperationID.mk_sb_taskConfigAlertAlarmNotifyEventOperation;
      }else if (cmd === 'ba') {
          //配置SOS报警触发按键模式
          operationID = TaskOperationID.mk_sb_taskConfigSosAlarmTriggerModeOperation;
      }else if (cmd === 'bb') {
          //配置SOS报警定位策略
          operationID = TaskOperationID.mk_sb_taskConfigSosAlarmPositioningStrategyOperation;
      }else if (cmd === 'bc') {
          //配置SOS报警定位数据上报间隔
          operationID = TaskOperationID.mk_sb_taskConfigSosAlarmReportIntervalOperation;
      }else if (cmd === 'bd') {
          //配置SOS报警事件通知
          operationID = TaskOperationID.mk_sb_taskConfigSosAlarmNotifyEventOperation;
      }else if (cmd === 'c0') {
          //读取多少天本地存储的数据
          operationID = TaskOperationID.mk_sb_taskReadNumberOfDaysStoredDataOperation;
      }else if (cmd === 'c1') {
          //清除存储的所有数据
          operationID = TaskOperationID.mk_sb_taskClearAllDatasOperation;
      }else if (cmd === 'c2') {
          //暂停/恢复数据传输
          operationID = TaskOperationID.mk_sb_taskPauseSendLocalDataOperation;
      }else if (cmd === 'd0') {
          //配置室外蓝牙定位上报间隔
          operationID = TaskOperationID.mk_sb_taskConfigOutdoorBLEReportIntervalOperation;
      }else if (cmd === 'd1') {
          //配置室外GPS定位上报间隔
          operationID = TaskOperationID.mk_sb_taskConfigOutdoorGPSReportIntervalOperation;
      }

  return dataParserGetDataSuccess({success}, operationID);
}

export function parseReadDataWithCharacteristic(
  uuid: string,
  data: Uint8Array,
): TaskParseResult {
  const normalized = normalizeUuid(uuid);
  if (normalized === '2A24') {
    const modeID = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {modeID},
      TaskOperationID.mk_sb_taskReadDeviceModelOperation,
    );
  }
  if (normalized === '2A26') {
    const firmware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {firmware},
      TaskOperationID.mk_sb_taskReadFirmwareOperation,
    );
  }
  if (normalized === '2A27') {
    const hardware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {hardware},
      TaskOperationID.mk_sb_taskReadHardwareOperation,
    );
  }
  if (normalized === '2A28') {
    const software = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {software},
      TaskOperationID.mk_sb_taskReadSoftwareOperation,
    );
  }
  if (normalized === '2A29') {
    const manufacturer = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {manufacturer},
      TaskOperationID.mk_sb_taskReadManufacturerOperation,
    );
  }
  if (normalized === 'AA00') {
    const hexContent = hexStringFromData(data);
    let state = '';
    // 对齐 MKSBTaskAdopter.m；兼容 notify 带 padding（length >= 10）
    if (hexContent.length >= 10 && hexContent.startsWith('ed01')) {
      state = hexContent.substring(8, 10);
    }
    return dataParserGetDataSuccess(
      {state},
      TaskOperationID.mk_sb_connectPasswordOperation,
    );
  }
  if (normalized === 'AA02') {
    return parseCustomData(data);
  }
  return {};
}

export function parseWriteDataWithCharacteristic(
  _uuid: string,
  _data: Uint8Array,
): TaskParseResult {
  return {};
}
