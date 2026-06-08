/** Auto-generated from MKSBInterface.m */
import MKSBCentralManager from "./MKSBCentralManager";
import {TaskOperationID} from "./TaskOperationID";
import {buildPacketReadCommand, buildReadCommand} from "./protocol/CommandBuilder";

type SucBlock = (data: {msg: string; code: string; result: unknown}) => void;
type FailedBlock = (error: Error) => void;

const central = () => MKSBCentralManager.shared();

function readData(
  taskID: TaskOperationID,
  cmdFlag: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addTaskWithTaskID(taskID, buildReadCommand(cmdFlag), suc, failed);
}

function readGatt(
  taskID: TaskOperationID,
  uuid: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addReadTaskWithTaskID(taskID, uuid, suc, failed);
}

export const MKSBInterface = {
  read_adv_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadAdvIntervalOperation, "35", suc, failed);
  },
  read_alarm_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadAlarmTypeOperation, "b5", suc, failed);
  },
  read_alert_alarm_notify_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadAlertAlarmNotifyStatusOperation, "b9", suc, failed);
  },
  read_alert_alarm_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadAlertAlarmPositioningStrategyOperation, "b8", suc, failed);
  },
  read_alert_alarm_trigger_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadAlertAlarmTriggerModeOperation, "b7", suc, failed);
  },
  read_auto_power_on(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadAutoPowerOnOperation, "2b", suc, failed);
  },
  read_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBatteryInformationOperation, "28", suc, failed);
  },
  read_battery_voltage(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBatteryVoltageOperation, "19", suc, failed);
  },
  read_ble_positioning_number_of_mac(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBlePositioningNumberOfMacOperation, "83", suc, failed);
  },
  read_ble_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBlePositioningTimeoutOperation, "82", suc, failed);
  },
  read_bluetooth_fix_mechanism(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBluetoothFixMechanismOperation, "81", suc, failed);
  },
  read_broadcast_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBroadcastTimeoutOperation, "32", suc, failed);
  },
  read_buzzer_sound_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBuzzerSoundTypeOperation, "23", suc, failed);
  },
  read_bxp_button_alarm_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBXPButtonAlarmFilterStatusOperation, "6d", suc, failed);
  },
  read_bxp_button_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadBXPButtonFilterStatusOperation, "6c", suc, failed);
  },
  read_connectation_need_password(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadConnectationNeedPasswordOperation, "30", suc, failed);
  },
  read_device_info_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadDeviceInfoPayloadDataOperation, "a1", suc, failed);
  },
  read_device_model(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_sb_taskReadDeviceModelOperation, "2A24", suc, failed);
  },
  read_device_name(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadDeviceNameOperation, "34", suc, failed);
  },
  read_downlink_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadDownlinkPositioningStrategyOperation, "b0", suc, failed);
  },
  read_event_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadEventPayloadDataOperation, "a4", suc, failed);
  },
  read_exit_alarm_type_time(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadExitAlarmTypeTimeOperation, "b6", suc, failed);
  },
  read_filter_adv_name_list(suc?: SucBlock, failed?: FailedBlock) {
    central().addTaskWithTaskID(
      TaskOperationID.mk_sb_taskReadFilterAdvNameListOperation,
      "ee005800",
      suc,
      failed,
    );
  },
  read_filter_bxp_tag_id_list(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterBXPTagIDListOperation, "71", suc, failed);
  },
  read_filter_by_adv_name_precise_match(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByAdvNamePreciseMatchOperation, "56", suc, failed);
  },
  read_filter_by_adv_name_reverse_filter(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByAdvNameReverseFilterOperation, "57", suc, failed);
  },
  read_filter_by_beacon_major_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBeaconMajorRangeOperation, "5b", suc, failed);
  },
  read_filter_by_beacon_minor_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBeaconMinorRangeOperation, "5c", suc, failed);
  },
  read_filter_by_beacon_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBeaconStatusOperation, "5a", suc, failed);
  },
  read_filter_by_beacon_uuid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBeaconUUIDOperation, "5d", suc, failed);
  },
  read_filter_by_bxp_beacon_major_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBXPBeaconMajorRangeOperation, "66", suc, failed);
  },
  read_filter_by_bxp_beacon_minor_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBXPBeaconMinorRangeOperation, "67", suc, failed);
  },
  read_filter_by_bxp_beacon_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBXPBeaconStatusOperation, "65", suc, failed);
  },
  read_filter_by_bxp_beacon_uuid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBXPBeaconUUIDOperation, "68", suc, failed);
  },
  read_filter_by_bxp_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByBXPTagIDStatusOperation, "6e", suc, failed);
  },
  read_filter_by_mac_precise_match(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByMacPreciseMatchOperation, "53", suc, failed);
  },
  read_filter_by_mac_reverse_filter(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByMacReverseFilterOperation, "54", suc, failed);
  },
  read_filter_by_other_conditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByOtherConditionsOperation, "7b", suc, failed);
  },
  read_filter_by_other_relationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByOtherRelationshipOperation, "7a", suc, failed);
  },
  read_filter_by_other_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByOtherStatusOperation, "79", suc, failed);
  },
  read_filter_by_pir_delay_response_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByPirDelayResponseStatusOperation, "76", suc, failed);
  },
  read_filter_by_pir_detection_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByPirDetectionStatusOperation, "73", suc, failed);
  },
  read_filter_by_pir_door_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByPirDoorStatusOperation, "75", suc, failed);
  },
  read_filter_by_pir_major_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByPirMajorRangeOperation, "77", suc, failed);
  },
  read_filter_by_pir_minor_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByPirMinorRangeOperation, "78", suc, failed);
  },
  read_filter_by_pir_sensor_sensitivity(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByPirSensorSensitivityOperation, "74", suc, failed);
  },
  read_filter_by_pir_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByPirStatusOperation, "72", suc, failed);
  },
  read_filter_by_tlm_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByTLMStatusOperation, "63", suc, failed);
  },
  read_filter_by_tlm_version(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByTLMVersionOperation, "64", suc, failed);
  },
  read_filter_by_uid_instance_id(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByUIDInstanceIDOperation, "60", suc, failed);
  },
  read_filter_by_uid_namespace_id(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByUIDNamespaceIDOperation, "5f", suc, failed);
  },
  read_filter_by_uid_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByUIDStatusOperation, "5e", suc, failed);
  },
  read_filter_by_url_content(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByURLContentOperation, "62", suc, failed);
  },
  read_filter_by_url_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterByURLStatusOperation, "61", suc, failed);
  },
  read_filter_mac_address_list(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterMACAddressListOperation, "55", suc, failed);
  },
  read_filter_relationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterRelationshipOperation, "52", suc, failed);
  },
  read_filter_type_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadFilterTypeStatusOperation, "59", suc, failed);
  },
  read_firmware(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_sb_taskReadFirmwareOperation, "2A26", suc, failed);
  },
  read_gps_limit_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadGPSLimitPayloadDataOperation, "a5", suc, failed);
  },
  read_gps_positioning(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadGPSPositioningOperation, "84", suc, failed);
  },
  read_hardware(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_sb_taskReadHardwareOperation, "2A27", suc, failed);
  },
  read_hardware_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadHardwareTypeOperation, "2c", suc, failed);
  },
  read_heartbeat_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadHeartbeatIntervalOperation, "20", suc, failed);
  },
  read_heartbeat_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadHeartbeatPayloadDataOperation, "a2", suc, failed);
  },
  read_indicator_settings(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadIndicatorSettingsOperation, "27", suc, failed);
  },
  read_lc_gps_extrme_mode_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLCGpsExtrmeModeStatusOperation, "85", suc, failed);
  },
  read_lcpdop(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLCPDOPOperation, "87", suc, failed);
  },
  read_lc_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLCPositioningTimeoutOperation, "86", suc, failed);
  },
  read_lorawan_adrack_delay(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanADRACKDelayOperation, "9e", suc, failed);
  },
  read_lorawan_adrack_limit(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanADRACKLimitOperation, "9d", suc, failed);
  },
  read_lorawan_appeui(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanAPPEUIOperation, "94", suc, failed);
  },
  read_lorawan_appkey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanAPPKEYOperation, "95", suc, failed);
  },
  read_lorawan_appskey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanAPPSKEYOperation, "97", suc, failed);
  },
  read_lorawan_ch(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanCHOperation, "99", suc, failed);
  },
  read_lorawan_devaddr(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanDEVADDROperation, "96", suc, failed);
  },
  read_lorawan_deveui(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanDEVEUIOperation, "93", suc, failed);
  },
  read_lorawan_dr(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanDROperation, "9a", suc, failed);
  },
  read_lorawan_duty_cycle_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanDutyCycleStatusOperation, "9c", suc, failed);
  },
  read_lorawan_modem(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanModemOperation, "92", suc, failed);
  },
  read_lorawan_network_check_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanNetworkCheckIntervalOperation, "a0", suc, failed);
  },
  read_lorawan_network_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanNetworkStatusOperation, "90", suc, failed);
  },
  read_lorawan_nwkskey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanNWKSKEYOperation, "98", suc, failed);
  },
  read_lorawan_region(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanRegionOperation, "91", suc, failed);
  },
  read_lorawan_time_sync_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanDevTimeSyncIntervalOperation, "9f", suc, failed);
  },
  read_lorawan_uplink_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLorawanUplinkStrategyOperation, "9b", suc, failed);
  },
  read_low_power_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLowPowerPayloadDataOperation, "a3", suc, failed);
  },
  read_low_power_payload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLowPowerPayloadStatusOperation, "1e", suc, failed);
  },
  read_low_power_prompt(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLowPowerPromptOperation, "1f", suc, failed);
  },
  read_lr_autonomous_aiding(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLRAutonomousAidingOperation, "8c", suc, failed);
  },
  read_lrgps_data_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLRGPSDataTypeOperation, "88", suc, failed);
  },
  read_lr_latitude_longitude(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLRLatitudeLongitudeOperation, "8d", suc, failed);
  },
  read_lr_notify_on_ephemeris_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLRNotifyOnEphemerisStatusOperation, "8e", suc, failed);
  },
  read_lr_positioning_system(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLRPositioningSystemOperation, "8b", suc, failed);
  },
  read_lr_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLRPositioningTimeoutOperation, "89", suc, failed);
  },
  read_lr_statellite_threshold(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadLRStatelliteThresholdOperation, "8a", suc, failed);
  },
  read_mac_address(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMacAddressOperation, "15", suc, failed);
  },
  read_man_down_detection(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadManDownDetectionOperation, "b1", suc, failed);
  },
  read_man_down_detection_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadManDownDetectionTimeoutOperation, "b3", suc, failed);
  },
  read_man_down_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadManDownPositioningStrategyOperation, "b2", suc, failed);
  },
  read_man_down_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadManDownReportIntervalOperation, "b4", suc, failed);
  },
  read_manufacturer(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_sb_taskReadManufacturerOperation, "2A29", suc, failed);
  },
  read_motion_mode_events(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModeEventsOperation, "44", suc, failed);
  },
  read_motion_mode_number_of_fix_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModeNumberOfFixOnEndOperation, "4a", suc, failed);
  },
  read_motion_mode_number_of_fix_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModeNumberOfFixOnStartOperation, "45", suc, failed);
  },
  read_motion_mode_pos_strategy_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModePosStrategyInTripOperation, "48", suc, failed);
  },
  read_motion_mode_pos_strategy_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModePosStrategyOnEndOperation, "4c", suc, failed);
  },
  read_motion_mode_pos_strategy_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModePosStrategyOnStartOperation, "46", suc, failed);
  },
  read_motion_mode_pos_strategy_on_stationary(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModePosStrategyOnStationaryOperation, "4d", suc, failed);
  },
  read_motion_mode_report_interval_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModeReportIntervalInTripOperation, "47", suc, failed);
  },
  read_motion_mode_report_interval_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModeReportIntervalOnEndOperation, "4b", suc, failed);
  },
  read_motion_mode_report_interval_on_stationary(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModeReportIntervalOnStationaryOperation, "4e", suc, failed);
  },
  read_motion_mode_trip_end_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotionModeTripEndTimeoutOperation, "49", suc, failed);
  },
  read_motor_state(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadMotorStateOperation, "25", suc, failed);
  },
  read_off_by_button(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadOffByButtonOperation, "1d", suc, failed);
  },
  read_offline_fix_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadOfflineFixStatusOperation, "8f", suc, failed);
  },
  read_outdoor_ble_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadOutdoorBLEReportIntervalOperation, "d0", suc, failed);
  },
  read_outdoor_gps_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadOutdoorGPSReportIntervalOperation, "d1", suc, failed);
  },
  read_password(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadPasswordOperation, "31", suc, failed);
  },
  read_pcba_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadPCBAStatusOperation, "17", suc, failed);
  },
  read_periodic_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadPeriodicModePositioningStrategyOperation, "40", suc, failed);
  },
  read_periodic_mode_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadPeriodicModeReportIntervalOperation, "41", suc, failed);
  },
  read_positioning_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadPositioningPayloadDataOperation, "a6", suc, failed);
  },
  read_precise_match_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadPreciseMatchTagIDStatusOperation, "6f", suc, failed);
  },
  read_reverse_filter_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadReverseFilterTagIDStatusOperation, "70", suc, failed);
  },
  read_rssi_filter_value(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadRssiFilterValueOperation, "51", suc, failed);
  },
  read_scanning_phy_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadScanningPHYTypeOperation, "50", suc, failed);
  },
  read_selftest_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadSelftestStatusOperation, "16", suc, failed);
  },
  read_shutdown_payload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadShutdownPayloadStatusOperation, "1c", suc, failed);
  },
  read_software(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_sb_taskReadSoftwareOperation, "2A28", suc, failed);
  },
  read_sos_alarm_notify_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadSosAlarmNotifyStatusOperation, "bd", suc, failed);
  },
  read_sos_alarm_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadSosAlarmPositioningStrategyOperation, "bb", suc, failed);
  },
  read_sos_alarm_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadSosAlarmReportIntervalOperation, "bc", suc, failed);
  },
  read_sos_alarm_trigger_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadSosAlarmTriggerModeOperation, "ba", suc, failed);
  },
  read_standby_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadStandbyModePositioningStrategyOperation, "3f", suc, failed);
  },
  read_three_axis_motion_parameters(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadThreeAxisMotionParametersOperation, "22", suc, failed);
  },
  read_three_axis_wakeup_conditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadThreeAxisWakeupConditionsOperation, "21", suc, failed);
  },
  read_time_zone(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadTimeZoneOperation, "14", suc, failed);
  },
  read_timing_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadTimingModePositioningStrategyOperation, "42", suc, failed);
  },
  read_timing_mode_reporting_time_point(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadTimingModeReportingTimePointOperation, "43", suc, failed);
  },
  read_tx_power(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadTxPowerOperation, "33", suc, failed);
  },
  read_vibration_intensity(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadVibrationIntensityOperation, "24", suc, failed);
  },
  read_wifi_data_type(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadWifiDataTypeOperation, "7d", suc, failed);
  },
  read_wifi_fix_mechanism(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadWifiFixMechanismOperation, "7e", suc, failed);
  },
  read_wifi_number_of_bssid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadWifiNumberOfBSSIDOperation, "80", suc, failed);
  },
  read_wifi_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadWifiPositioningTimeoutOperation, "7f", suc, failed);
  },
  read_work_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_sb_taskReadWorkModeOperation, "1b", suc, failed);
  },
};

export default MKSBInterface;
