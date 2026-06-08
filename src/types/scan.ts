import {ScannedDeviceModel} from '../sdk/MKSBSKDDefines';

export interface ScanListItem extends ScannedDeviceModel {
  scanTime: string;
  lastScanDate: number;
}
