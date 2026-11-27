import { useEffect, useState } from 'react';
import * as Battery from 'expo-battery';
import { useAppStore } from '@/store/appStore';

export function usePerformanceMode(): 'high' | 'low' {
  const setting = useAppStore((state) => state.settings.performanceMode);
  const projects = useAppStore((state) => state.projects.length);
  const files = useAppStore((state) => state.files.length);
  const [lowBattery, setLowBattery] = useState(false);
  const [lowPower, setLowPower] = useState(false);

  useEffect(() => {
    let mounted = true;
    Battery.getBatteryLevelAsync()
      .then((level) => {
        if (mounted) setLowBattery(level >= 0 && level <= 0.2);
      })
      .catch(() => {});
    Battery.isLowPowerModeEnabledAsync()
      .then((value) => {
        if (mounted) setLowPower(value);
      })
      .catch(() => {});

    const levelSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
      setLowBattery(batteryLevel >= 0 && batteryLevel <= 0.2);
    });
    const powerSub = Battery.addLowPowerModeListener(({ lowPowerMode }) => {
      setLowPower(lowPowerMode);
    });

    return () => {
      mounted = false;
      levelSub.remove();
      powerSub.remove();
    };
  }, []);

  if (setting === 'low') return 'low';
  if (setting === 'high') return 'high';
  if (lowBattery || lowPower) return 'low';
  if (projects + files > 55) return 'low';
  return 'high';
}
