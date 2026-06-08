import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import TabScreenLayout from '../components/TabScreenLayout';
import NormalTextCell from '../components/cells/NormalTextCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {useTabBackToScan} from '../hooks/useTabBackToScan';
import {TIME_ZONE_LIST} from '../constants/timeZones';
import {msbRead, msbConfig, apiErrorMessage, waitForBleReady} from '../utils/msbApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** 对齐 iOS MKSBSDeviceSettingController / MKSBSDeviceSettingModel */
const DeviceSettingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const onBack = useTabBackToScan();
  const [loading, setLoading] = useState(true);
  const [timeZone, setTimeZone] = useState(24);
  const [lowPowerPayload, setLowPowerPayload] = useState(false);
  const [lowPowerPrompt, setLowPowerPrompt] = useState(0);
  const [timezonePicker, setTimezonePicker] = useState(false);
  const [promptPicker, setPromptPicker] = useState(false);

  const LOW_POWER_PROMPT_OPTIONS = [
    '10%',
    '20%',
    '30%',
    '40%',
    '50%',
    '60%',
  ];

  const readData = useCallback(async () => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      const tz = await msbRead.timeZone();
      const lp = await msbRead.lowPowerPayloadStatus();
      const prompt = await msbRead.lowPowerPrompt();
      setTimeZone(Number(tz.timeZone ?? 0) + 24);
      setLowPowerPayload(Boolean(lp.isOn));
      setLowPowerPrompt(Number(prompt.prompt ?? 0));
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      readData();
    }, [readData]),
  );

  const saveData = async () => {
    setLoading(true);
    try {
      await msbConfig.timeZone(timeZone - 24);
      await msbConfig.lowPowerPayloadStatus(lowPowerPayload);
      await msbConfig.lowPowerPrompt(lowPowerPrompt);
      showToast('Success');
      setTimezonePicker(false);
      setPromptPicker(false);
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const factoryReset = () => {
    Alert.alert(
      'Factory Reset',
      'After factory reset,all the data will be reseted to the factory values.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'OK',
          onPress: async () => {
            setLoading(true);
            try {
              await msbConfig.factoryReset();
              showToast(
                'Factory reset successfully!Please reconnect the device.',
              );
            } catch (e) {
              showToast(apiErrorMessage(e));
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  return (
    <TabScreenLayout
      title="Device Settings"
      onBack={onBack}
      onSave={saveData}
      loading={loading}
      backgroundColor="#F2F2F2">
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Local Data Sync"
            showArrow
            onPress={() => navigation.navigate('LocalDataSync')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Indicator Settings"
            showArrow
            onPress={() => navigation.navigate('IndicatorSettings')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Current Time Zone"
            value={TIME_ZONE_LIST[timeZone] ?? TIME_ZONE_LIST[24]}
            onPress={() => setTimezonePicker(true)}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Low-power Payload"
            value={lowPowerPayload}
            onValueChange={setLowPowerPayload}
          />
        </View>
        <View style={styles.group}>
          <PickerButtonCell
            label="Low Power Prompt"
            value={LOW_POWER_PROMPT_OPTIONS[lowPowerPrompt] ?? LOW_POWER_PROMPT_OPTIONS[0]}
            onPress={() => setPromptPicker(true)}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="ON/OFF Settings"
            showArrow
            onPress={() => navigation.navigate('OnOffSettings')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Device Information"
            showArrow
            onPress={() => navigation.navigate('DeviceInfo')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Factory Reset"
            showArrow
            onPress={factoryReset}
          />
        </View>
      </KeyboardFormScrollView>

      <OptionPickerModal
        visible={timezonePicker}
        title="Current Time Zone"
        options={TIME_ZONE_LIST}
        selectedIndex={timeZone}
        onSelect={setTimeZone}
        onDismiss={() => setTimezonePicker(false)}
      />
      <OptionPickerModal
        visible={promptPicker}
        title="Low Power Prompt"
        options={LOW_POWER_PROMPT_OPTIONS}
        selectedIndex={lowPowerPrompt}
        onSelect={setLowPowerPrompt}
        onDismiss={() => setPromptPicker(false)}
      />
    </TabScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {
    backgroundColor: '#fff',
    marginBottom: 0,
  },
});

export default DeviceSettingScreen;
