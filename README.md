# MKLoRaWANSB (React Native)

LW006 设备的 React Native 版本，由原生工程 `MKLoRaWAN-SB` 迁移。

- **路径**: `/Users/aa/Desktop/RN/LoRa/MKLoRaWANSB`
- **协议**: LW006 v1.0.7（见 `LW006协议文档_v1.0.7.md`）
- **平台**: iOS + Android
- **原生参考**: `/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-SB`

## LW006 (SB) 设备特性

| 项 | 说明 |
|----|------|
| 广播 UUID | `AA0D` |
| Service Data | 14 字节（deviceType / battery / voltage 等） |
| Position | WIFI Fix + BLE Fix + GPS Fix（L76C/LR1110 分支） |
| GPS Fix | `deviceType=00` → LCGpsFix，`01` → LRGpsFix |

## 工程结构

```
src/
  sdk/                 # 对齐 MKLoRaWAN-SB SDK
    MKSBCentralManager.ts
    MKSBInterface.ts
    MKSBFTaskAdopter.ts
    MKSBSKDDataAdopter.ts
    TaskOperationID.ts
  screens/
  navigation/
  store/
scripts/
  generate_operation_id.py
  generate_task_adopter.py
  generate_interface.py
  buildMKSBInterfaceConfig.mjs
```

## 运行

```bash
cd /Users/aa/Desktop/RN/LoRa/MKLoRaWANSB
npm install
npm start
# 另开终端
npm run ios
# 或
npm run android
```

## SDK 代码生成（更新原生后）

```bash
python3 scripts/generate_operation_id.py
python3 scripts/generate_task_adopter.py
python3 scripts/generate_interface.py
node scripts/buildMKSBInterfaceConfig.mjs
```

图片资源在 `assets/images/`（`sb_*` 前缀）。

## 阶段说明

| 阶段 | 状态 |
|------|------|
| 1. RN 工程壳 + BLE SDK + 扫描/连接 | 完成 |
| 2. 各 Tab 配置页业务逻辑 | 进行中 |
| 3. OTA / DFU | 待适配 SB 原生 |
| 4. 本地存储同步 / 数据库 | 待做 |
