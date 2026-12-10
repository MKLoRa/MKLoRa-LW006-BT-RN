# MKLoRaWANSB (LW006) — React Native App

React Native cross-platform configuration app (iOS + Android) for the **LW006** device. The BLE SDK and page structure are ported from the native iOS module `MKLoRaWAN-SB`.

| Item | Value |
| --- | --- |
| Product | LW006 |
| Protocol | LW006 protocol V1.0.7 |
| RN project | `MKLoRaWANSB` |
| SDK prefix | `MKSB` (`mk_sb_*`) |
| Scan service UUID | `AA0D` |
| Command characteristic | `AA02` |
| Native reference | `/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-SB` |

## Design instructions

The BLE layer mirrors the native SDK and lives in `src/sdk/`:

- `MKSBCentralManager` — global manager: Bluetooth state, scanning, connection, the serial task queue and notification callbacks.
- `MKSBInterface` — read commands and data parsing after the device is connected.
- `MKSBInterfaceConfig` — configuration (write) commands.
- `MKSBTaskAdopter` — frame parsing and task-ID mapping.
- `MKSBSDKDefines` — protocol constants and enums.
- `MKSBConnectModel` — connection/session state.

## Scanning Stage

In this stage `MKSBCentralManager` scans and parses the advertisement data of LW006 devices.

```ts
import MKSBCentralManager from './src/sdk/MKSBCentralManager';

const manager = MKSBCentralManager.shared();
manager.delegate = {
  mk_sb_receiveDevice: device => {
    console.log(device.deviceName, device.macAddress, device.rssi, device.voltage);
  },
};
await manager.startScan();
// Stop when the device list is ready.
manager.stopScan();
```

## Connection Stage

The advertisement data includes whether the device requires a password (`needPassword`). Pass an 8-character password when required; otherwise connect without a password.

```ts
await manager.connectPeripheral(device.id);              // no password
await manager.connectPeripheral(device.id, '12345678');  // password required
```

```ts
await manager.disconnect();
```

# Get Started

### Development environment

- Node.js >= 22 and npm.
- iOS: Xcode + CocoaPods; run `cd ios && pod install` before building.
- Android: Android Studio (SDK 36), JDK 17+ and USB debugging enabled on the phone.

### Install and run

```bash
cd /Users/aa/Desktop/RN/LoRa/MKLoRaWANSB
npm install
npm start
```

In another terminal:

```bash
npm run ios      # iOS
# or
npm run android  # Android
```

On Android, if Metro cannot connect, run `npm run android:reverse` and build again. Grant Bluetooth and location / nearby-devices permissions on first launch.

## Start Developing

### Get the shared instance of the manager

```ts
const manager = MKSBCentralManager.shared();
```

### 1. Scan for devices

```ts
manager.delegate = {
  mk_sb_receiveDevice: device => {
    // device: ScannedDeviceModel
  },
};
await manager.startScan();
manager.stopScan();
```

### 2. Connect to a device

```ts
try {
  const device = await manager.connectPeripheral(deviceId, password);
  // connected
} catch (error) {
  // connection failed
}
```

### 3. Monitor the connection state

```ts
const status = manager.connectStatus;        // CentralConnectStatus
const bluetooth = manager.centralStatus();   // CentralManagerStatus
```

```ts
manager.setTabBarDisconnectListener({
  onDisconnectType: type => {
    // mk_sb_deviceDisconnectTypeNotification
  },
  onConnectStateChanged: () => {
    // mk_sb_peripheralConnectStateChangedNotification
  },
  onCentralStateChanged: () => {
    // mk_sb_centralManagerStateChangedNotification
  },
});
```

The raw notification names are exported as well:

```ts
import {NOTIFICATIONS} from './src/sdk/MKSBCentralManager';
// NOTIFICATIONS.connectStateChanged / centralStateChanged / deviceDisconnectType
```

### 4. Read and configure the device

After the device is connected, use the helpers in `MKSBInterface` (reads) and `MKSBInterfaceConfig` (configuration). They are thin wrappers around the manager's serial task queue:

```ts
manager.addTaskWithTaskID(
  operationID,
  commandHex,
  response => {
    // response.result contains the parsed data
  },
  error => {
    // handle the error
  },
);
```

Read and config helpers follow the native block pattern: `helper(sucBlock, failedBlock)`.

### 5. Monitor device logs

```ts
manager.logDelegate = {
  mk_sb_receiveLog: log => {
    console.log(log);
  },
};
manager.notifyLogData(true);
```

## SDK code generation

Regenerate the TypeScript protocol layer from the native SDK after updating the native module:

```bash
python3 scripts/generate_operation_id.py
python3 scripts/generate_task_adopter.py
python3 scripts/generate_interface.py
node scripts/buildMKSBInterfaceConfig.mjs
```

## Project notes

- Advertisement: Service Data on `AA0D`, 14 bytes (device type, battery, voltage and so on).
- Position: Wi-Fi Fix + BLE Fix + GPS Fix (L76C / LR1110 branches).
- The GPS page branches by `deviceType`: `00` uses LC GPS Fix and `01` uses LR GPS Fix.
- Stage 1 (RN shell + BLE SDK + scan/connect) is complete; tab pages are in progress and DFU is pending.
- Main screens: Scan, LoRa, Position, General, Device settings, Device info, Update (OTA) and About.

# Change log

* 20261210 Rewrite the README in English;
