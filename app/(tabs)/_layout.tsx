import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme/tokens';
import { useAppStore } from '@/store/appStore';

const ICONS: Record<string, { active: keyof typeof Ionicons.glyphMap; idle: keyof typeof Ionicons.glyphMap }> = {
  index: { active: 'planet', idle: 'planet-outline' },
  projects: { active: 'layers', idle: 'layers-outline' },
  files: { active: 'document-text', idle: 'document-text-outline' },
  ai: { active: 'sparkles', idle: 'sparkles-outline' },
  settings: { active: 'settings', idle: 'settings-outline' },
};

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const haptics = useAppStore((state) => state.settings.haptics);

  return (
    <Tabs
      screenListeners={{
        tabPress: () => {
          if (haptics) Haptics.selectionAsync().catch(() => {});
        },
      }}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.white,
        tabBarInactiveTintColor: 'rgba(245,245,245,0.32)',
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.black },
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'rgba(0,0,0,0.97)',
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: 'rgba(255,255,255,0.12)',
          height: 58 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 4,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: 9.5,
          letterSpacing: 0.3,
          marginTop: 1,
        },
        tabBarIcon: ({ focused, color }) => {
          const icons = ICONS[route.name] ?? ICONS.index;
          return (
            <View style={styles.iconWrap}>
              {focused ? <View style={styles.activeGlow} /> : null}
              <Ionicons name={focused ? icons.active : icons.idle} size={20} color={color} />
            </View>
          );
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Космос' }} />
      <Tabs.Screen name="projects" options={{ title: 'Проекты' }} />
      <Tabs.Screen name="files" options={{ title: 'Файлы' }} />
      <Tabs.Screen name="ai" options={{ title: 'ИИ' }} />
      <Tabs.Screen name="settings" options={{ title: 'Настройки' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: { width: 30, height: 24, alignItems: 'center', justifyContent: 'center' },
  activeGlow: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(234,246,255,0.1)',
    shadowColor: colors.neon,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
});
