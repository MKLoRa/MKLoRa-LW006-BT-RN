import type {BatteryCycleInfo} from './selftestApi';

export type SelftestFormState = {
  gps: string;
  acceData: string;
  flash: string;
  pcbaStatus: string;
  gpsPositioning: number;
  batteryInfo: BatteryCycleInfo;
  motorState: number;
  hwVersion: number;
};

export const EMPTY_BATTERY_INFO: BatteryCycleInfo = {
  workTimes: '',
  advCount: '',
  axisWakeupTimes: '',
  blePostionTimes: '',
  wifiPostionTimes: '',
  gpsPostionTimes: '',
  loraSendCount: '',
  loraPowerConsumption: '',
  flashOperationCount: '',
};
