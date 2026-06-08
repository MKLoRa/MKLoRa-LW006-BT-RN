import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readWifiFixSettings,
  configWifiFixSettings,
  apiErrorMessage,
  waitForBleReady,
} from '../utils/msbApi';
import {type WifiFixState, DEFAULT_WIFI_FIX} from '../utils/wifiFixModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const DATA_TYPE_OPTIONS = ['DAS(Semetech)', 'Customer'];
const MECHANISM_OPTIONS = ['Time Priority', 'RSSI Priority'];

const WifiFixScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<WifiFixState>(DEFAULT_WIFI_FIX);
  const [picker, setPicker] = useState<{
    title: string;
    options: string[];
    selectedIndex: number;
    onSelect: (index: number) => void;
  } | null>(null);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    setDataReady(false);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readWifiFixSettings();
      if (!cancelled()) {
        setState(data);
        setDataReady(true);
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

  const busy = loading || saving;

  const onSave = async () => {
    if (!dataReady || busy) {
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await configWifiFixSettings(state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const filterDigits = (t: string) => t.replace(/\D/g, '');

  return (
    <StackScreenLayout
      title="WIFI Fix"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={!dataReady || busy}
      loading={busy}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Positioning Timeout"
            value={state.timeout}
            placeholder="1 ~ 10"
            unit="s"
            maxLength={2}
            onChangeText={t => setState(s => ({...s, timeout: filterDigits(t)}))}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Number Of BSSID"
            value={state.number}
            placeholder="1 ~ 15"
            maxLength={2}
            onChangeText={t => setState(s => ({...s, number: filterDigits(t)}))}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="WIFI Data Type"
            value={DATA_TYPE_OPTIONS[state.dataType] ?? DATA_TYPE_OPTIONS[0]}
            onPress={() =>
              setPicker({
                title: 'WIFI Data Type',
                options: DATA_TYPE_OPTIONS,
                selectedIndex: state.dataType,
                onSelect: index => setState(s => ({...s, dataType: index})),
              })
            }
          />
          <View style={styles.line} />
          <PickerButtonCell
            label="WIFI Fix Mechanism"
            value={MECHANISM_OPTIONS[state.mechanism] ?? MECHANISM_OPTIONS[0]}
            onPress={() =>
              setPicker({
                title: 'WIFI Fix Mechanism',
                options: MECHANISM_OPTIONS,
                selectedIndex: state.mechanism,
                onSelect: index => setState(s => ({...s, mechanism: index})),
              })
            }
          />
        </View>
      </KeyboardFormScrollView>
      {picker ? (
        <OptionPickerModal
          visible
          title={picker.title}
          options={picker.options}
          selectedIndex={picker.selectedIndex}
          onSelect={index => {
            picker.onSelect(index);
            setPicker(null);
          }}
          onDismiss={() => setPicker(null)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e8e8e8',
    marginLeft: 15,
  },
});

export default WifiFixScreen;
