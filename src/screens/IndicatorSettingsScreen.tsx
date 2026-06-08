import React, {useCallback, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import type {IndicatorSettings} from '../sdk/MKSBSKDDataAdopter';
import {
  configIndicatorSettings,
  readIndicatorSettings,
} from '../utils/indicatorSettingsApi';
import {apiErrorMessage} from '../utils/msbApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const DEFAULT: IndicatorSettings = {
  deviceState: false,
  lowPower: false,
  charging: false,
  fullCharge: false,
  bluetoothConnection: false,
  networkCheck: false,
  inFix: false,
  fixSuccessful: false,
  failToFix: false,
};

const IndicatorSettingsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<IndicatorSettings>(DEFAULT);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      const data = await readIndicatorSettings();
      if (!cancelled()) {
        setState(data);
      }
    } catch (e) {
      if (!cancelled()) {
        showToast(apiErrorMessage(e));
      }
    } finally {
      if (!cancelled()) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      readData(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [readData]),
  );

  const onSave = async () => {
    setSaving(true);
    try {
      await configIndicatorSettings(state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const patch = (patchState: Partial<IndicatorSettings>) =>
    setState(s => ({...s, ...patchState}));

  return (
    <StackScreenLayout
      title="Indicator Settings"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      loading={loading || saving}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Device State"
            value={state.deviceState}
            onValueChange={v => patch({deviceState: v})}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Low-power"
            value={state.lowPower}
            onValueChange={v => patch({lowPower: v})}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Charging"
            value={state.charging}
            onValueChange={v => patch({charging: v})}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Full Charge"
            value={state.fullCharge}
            onValueChange={v => patch({fullCharge: v})}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Bluetooth Connection"
            value={state.bluetoothConnection}
            onValueChange={v => patch({bluetoothConnection: v})}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Network Check"
            value={state.networkCheck}
            onValueChange={v => patch({networkCheck: v})}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="In Fix"
            value={state.inFix}
            onValueChange={v => patch({inFix: v})}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Fix Successful"
            value={state.fixSuccessful}
            onValueChange={v => patch({fixSuccessful: v})}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Fail To Fix"
            value={state.failToFix}
            onValueChange={v => patch({failToFix: v})}
          />
        </View>
        <View style={styles.bottom} />
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
    marginLeft: 15,
  },
  bottom: {height: 24},
});

export default IndicatorSettingsScreen;
