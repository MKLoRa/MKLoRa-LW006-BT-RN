import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import StatusDigitRowCell from '../components/cells/StatusDigitRowCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import NormalTextCell from '../components/cells/NormalTextCell';
import ButtonNoteCell from '../components/cells/ButtonNoteCell';
import BatteryCycleInfoPanel from '../components/BatteryCycleInfoPanel';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  batteryReset,
  configGpsPositioning,
  GPS_POSITIONING_OPTIONS,
  hwVersionLabel,
  motorStateLabel,
  pcbaStatusDisplay,
  readSelftest,
  resetMotorState,
  selftestStatusDisplay,
  type SelftestState,
} from '../utils/selftestApi';
import {EMPTY_BATTERY_INFO} from '../utils/selftestModel';
import {apiErrorMessage} from '../utils/msbApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Selftest'>;

const DEFAULT: SelftestState = {
  gps: '0',
  acceData: '0',
  flash: '0',
  pcbaStatus: '0',
  gpsPositioning: 0,
  batteryInfo: EMPTY_BATTERY_INFO,
  motorState: 0,
  hwVersion: 0,
};

const SelftestScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [configuring, setConfiguring] = useState(false);
  const [state, setState] = useState<SelftestState>(DEFAULT);
  const [gpsPicker, setGpsPicker] = useState(false);

  const loadData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      const data = await readSelftest();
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
      loadData(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [loadData]),
  );

  const onGpsSelect = async (index: number) => {
    setGpsPicker(false);
    setConfiguring(true);
    try {
      await configGpsPositioning(index);
      setState(s => ({...s, gpsPositioning: index}));
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setConfiguring(false);
    }
  };

  const onBatteryReset = () => {
    Alert.alert('Warning!', 'Are you sure to reset battery?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'OK',
        onPress: async () => {
          setConfiguring(true);
          try {
            await batteryReset();
            await loadData(() => false);
          } catch (e) {
            showToast(apiErrorMessage(e));
          } finally {
            setConfiguring(false);
          }
        },
      },
    ]);
  };

  const onMotorReset = async () => {
    setConfiguring(true);
    try {
      await resetMotorState();
      await loadData(() => false);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setConfiguring(false);
    }
  };

  return (
    <StackScreenLayout
      title="Selftest Interface"
      onBack={() => navigation.goBack()}
      loading={loading || configuring}
      saving={configuring}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="Selftest Status:"
            activeDigits={selftestStatusDisplay(
              state.gps,
              state.acceData,
              state.flash,
            )}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="PCBA Status:"
            activeDigits={pcbaStatusDisplay(state.pcbaStatus)}
          />
        </View>
        <SectionSpacer />
        <PickerButtonCell
          label="GPS Positioning"
          value={GPS_POSITIONING_OPTIONS[state.gpsPositioning] ?? GPS_POSITIONING_OPTIONS[0]}
          onPress={() => setGpsPicker(true)}
        />
        <SectionSpacer />
        <BatteryCycleInfoPanel info={state.batteryInfo} />
        <SectionSpacer />
        <ButtonNoteCell
          label="Battery Reset"
          buttonTitle="Reset"
          note='*After replace with the new battery, need to click "Reset", otherwise the low power prompt will be unnormal.'
          onPress={onBatteryReset}
          disabled={loading || configuring}
        />
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Motor State"
            value={motorStateLabel(state.motorState)}
          />
        </View>
        <SectionSpacer />
        <ButtonNoteCell
          label="Reset Motor State"
          buttonTitle="Reset"
          onPress={onMotorReset}
          disabled={loading || configuring}
        />
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="HW Version"
            value={hwVersionLabel(state.hwVersion)}
          />
        </View>
        <View style={styles.bottom} />
      </KeyboardFormScrollView>

      {gpsPicker ? (
        <OptionPickerModal
          visible
          title="GPS Positioning"
          options={[...GPS_POSITIONING_OPTIONS]}
          selectedIndex={state.gpsPositioning}
          onSelect={onGpsSelect}
          onDismiss={() => setGpsPicker(false)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  bottom: {height: 24},
});

export default SelftestScreen;
