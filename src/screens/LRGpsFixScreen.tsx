import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readLrGpsFixSettings,
  configLrGpsFixSettings,
  apiErrorMessage,
  waitForBleReady,
} from '../utils/msbApi';
import {type LrGpsFixState, DEFAULT_LR_GPS_FIX} from '../utils/lrGpsFixModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const DATA_TYPE_OPTIONS = ['DAS', 'Customer'];
const SYSTEM_OPTIONS = ['GPS', 'Beidou', 'GPS&Beidou'];

const LRGpsFixScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<LrGpsFixState>(DEFAULT_LR_GPS_FIX);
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
      const data = await readLrGpsFixSettings();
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
      await configLrGpsFixSettings(state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const filterDigits = (t: string) => t.replace(/[^0-9-]/g, '');

  return (
    <StackScreenLayout
      title="GPS Fix"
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
            placeholder="5 ~ 50"
            unit="s"
            maxLength={2}
            onChangeText={t => setState(s => ({...s, timeout: filterDigits(t)}))}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Statellite Threshold"
            value={state.threshold}
            placeholder="4 ~ 10"
            maxLength={2}
            onChangeText={t => setState(s => ({...s, threshold: filterDigits(t)}))}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="GPS Data Type"
            value={DATA_TYPE_OPTIONS[state.dataType] ?? DATA_TYPE_OPTIONS[0]}
            onPress={() =>
              setPicker({
                title: 'GPS Data Type',
                options: DATA_TYPE_OPTIONS,
                selectedIndex: state.dataType,
                onSelect: index => setState(s => ({...s, dataType: index})),
              })
            }
          />
          <View style={styles.line} />
          <PickerButtonCell
            label="Positioning System"
            value={SYSTEM_OPTIONS[state.positionSystem] ?? SYSTEM_OPTIONS[0]}
            onPress={() =>
              setPicker({
                title: 'Positioning System',
                options: SYSTEM_OPTIONS,
                selectedIndex: state.positionSystem,
                onSelect: index => setState(s => ({...s, positionSystem: index})),
              })
            }
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Autonomous Aiding"
            value={state.aiding}
            onValueChange={aiding => setState(s => ({...s, aiding}))}
          />
        </View>
        {state.aiding ? (
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <TextFieldCell
                label="Latitude"
                value={state.latitude}
                onChangeText={t => setState(s => ({...s, latitude: filterDigits(t)}))}
              />
              <View style={styles.line} />
              <TextFieldCell
                label="Longitude"
                value={state.longitude}
                onChangeText={t => setState(s => ({...s, longitude: filterDigits(t)}))}
              />
            </View>
            <SectionSpacer />
            <View style={styles.group}>
              <TextSwitchCell
                label="Notify On Ephemeris Start"
                value={state.ephemerisStart}
                onValueChange={ephemerisStart =>
                  setState(s => ({...s, ephemerisStart}))
                }
              />
              <View style={styles.line} />
              <TextSwitchCell
                label="Notify On Ephemeris End"
                value={state.ephemerisEnd}
                onValueChange={ephemerisEnd => setState(s => ({...s, ephemerisEnd}))}
              />
            </View>
          </>
        ) : null}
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

export default LRGpsFixScreen;
