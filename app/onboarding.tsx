import { useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, space } from '@/theme/tokens';
import { useAppStore } from '@/store/appStore';
import { CosmicBackdrop } from '@/components/ui/CosmicBackdrop';
import { BlackHole } from '@/components/cosmos/BlackHole';
import { AppText } from '@/components/ui/Text';
import { NeonButton } from '@/components/ui/NeonButton';
import { PressableScale } from '@/components/ui/PressableScale';

const PAGES = [
  {
    id: 'brain',
    kicker: '01 · ПАМЯТЬ',
    title: 'Твой второй мозг',
    body: 'Проекты, заметки и код живут в одной локальной вселенной. Без облака, без подписок и без шума. Только ты и твои идеи.',
  },
  {
    id: 'cosmos',
    kicker: '02 · СТРУКТУРА',
    title: 'Планеты, спутники, материки',
    body: 'Проект — планета. Подпроект — спутник. Файл — материк на поверхности. Космос запоминает форму твоих мыслей.',
  },
  {
    id: 'ai',
    kicker: '03 · АССИСТЕНТ',
    title: 'Свой ключ. Свой ИИ.',
    body: 'Подключите OpenAI, Anthropic, Gemini или собственный endpoint. Ключ хранится только на устройстве. Без ключа всё работает офлайн.',
  },
];

function CosmosVisual() {
  return (
    <View style={styles.visual}>
      <Svg width={280} height={280} viewBox="0 0 280 280">
        <Ellipse cx={140} cy={140} rx={112} ry={62} stroke="rgba(255,255,255,0.1)" strokeWidth={0.8} fill="none" transform="rotate(-18 140 140)" />
        <Ellipse cx={140} cy={140} rx={84} ry={46} stroke="rgba(255,255,255,0.08)" strokeWidth={0.8} fill="none" transform="rotate(24 140 140)" />
        <Circle cx={140} cy={140} r={34} fill="rgba(234,246,255,0.1)" />
        <Circle cx={140} cy={140} r={17} fill="#ffffff" />
        <Circle cx={140} cy={140} r={23} stroke="rgba(234,246,255,0.5)" strokeWidth={0.8} fill="none" />

        <Circle cx={246} cy={104} r={20} fill="#d9e8ff" opacity={0.95} />
        <Path d="M 236 100 Q 243 94 252 99 Q 250 106 242 108 Q 234 106 236 100 Z" fill="#ffffff" opacity={0.6} />
        <Circle cx={248} cy={100} r={1.4} fill="#000000" opacity={0.5} />
        <Circle cx={246} cy={104} r={28} stroke="rgba(234,246,255,0.35)" strokeWidth={0.8} fill="none" />
        <Circle cx={262} cy={88} r={6} fill="#f5f5f5" />
        <Circle cx={262} cy={88} r={11} stroke="rgba(255,255,255,0.3)" strokeWidth={0.6} fill="none" />

        <Circle cx={54} cy={190} r={12} fill="#f5f5f5" opacity={0.8} />
        <Circle cx={54} cy={190} r={18} stroke="rgba(255,255,255,0.18)" strokeWidth={0.7} fill="none" />
        <Circle cx={44} cy={186} r={1.2} fill="#eaf6ff" />
        <Circle cx={72} cy={58} r={1.6} fill="#ffffff" opacity={0.8} />
        <Circle cx={208} cy={226} r={1.2} fill="#d9e8ff" opacity={0.7} />
      </Svg>
    </View>
  );
}

function AiVisual() {
  return (
    <View style={styles.visual}>
      <Svg width={280} height={280} viewBox="0 0 280 280">
        <Circle cx={140} cy={140} r={104} stroke="rgba(255,255,255,0.08)" strokeWidth={0.8} fill="none" />
        <Circle cx={140} cy={140} r={78} stroke="rgba(255,255,255,0.12)" strokeWidth={0.8} strokeDasharray="1 7" fill="none" />
        <Circle cx={140} cy={140} r={52} fill="rgba(234,246,255,0.06)" />
        <Circle cx={140} cy={140} r={34} stroke="rgba(234,246,255,0.4)" strokeWidth={1} fill="none" />
        <Circle cx={140} cy={62} r={2} fill="#ffffff" />
        <Circle cx={220} cy={174} r={1.5} fill="#eaf6ff" />
        <Circle cx={72} cy={196} r={1.5} fill="#d9e8ff" />
      </Svg>
      <View style={styles.keyBadge}>
        <Ionicons name="key-outline" size={30} color={colors.white} />
      </View>
      <View style={[styles.shield, { right: 54, bottom: 46 }]}>
        <Ionicons name="shield-checkmark-outline" size={16} color={colors.neon} />
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<(typeof PAGES)[number]>>(null);

  const finish = (goToAi = false) => {
    completeOnboarding();
    router.replace(goToAi ? '/(tabs)/ai' : '/(tabs)');
  };

  const next = () => {
    if (index === PAGES.length - 1) {
      finish(false);
      return;
    }
    listRef.current?.scrollToOffset({ offset: width * (index + 1), animated: true });
    setIndex(index + 1);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(event.nativeEvent.contentOffset.x / width);
    if (page !== index) setIndex(page);
  };

  return (
    <View style={styles.root}>
      <CosmicBackdrop density="normal" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <AppText style={styles.brand}>NEBULA BRAIN</AppText>
          <PressableScale onPress={() => finish(false)} hitSlop={12}>
            <AppText style={styles.skip}>Пропустить</AppText>
          </PressableScale>
        </View>

        <FlatList
          ref={listRef}
          style={styles.list}
          data={PAGES}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScroll}
          getItemLayout={(_, itemIndex) => ({
            length: width,
            offset: width * itemIndex,
            index: itemIndex,
          })}
          renderItem={({ item, index: pageIndex }) => (
            <View style={[styles.page, { width }]}>
              <Animated.View entering={FadeIn.duration(500)} style={styles.visualWrap}>
                {pageIndex === 0 ? (
                  <View style={styles.blackHoleWrap}>
                    <BlackHole size={250} animated intensity={0.95} />
                  </View>
                ) : pageIndex === 1 ? (
                  <CosmosVisual />
                ) : (
                  <AiVisual />
                )}
              </Animated.View>
              <Animated.View
                entering={FadeInUp.delay(120).duration(520)}
                style={styles.copy}
              >
                <AppText style={styles.kicker}>{item.kicker}</AppText>
                <AppText style={styles.title}>{item.title}</AppText>
                <AppText style={styles.body}>{item.body}</AppText>
              </Animated.View>
            </View>
          )}
        />

        <View style={styles.footer}>
          <View style={styles.dots}>
            {PAGES.map((page, dotIndex) => (
              <View
                key={page.id}
                style={[styles.dot, dotIndex === index && styles.dotActive]}
              />
            ))}
          </View>
          <NeonButton
            label={index === PAGES.length - 1 ? 'Начать офлайн' : 'Далее'}
            iconRight={index === PAGES.length - 1 ? 'planet-outline' : 'arrow-forward'}
            variant="primary"
            size="lg"
            fullWidth
            onPress={next}
          />
          {index === PAGES.length - 1 ? (
            <NeonButton
              label="Настроить ИИ-ключ"
              icon="key-outline"
              variant="ghost"
              size="md"
              fullWidth
              onPress={() => finish(true)}
            />
          ) : (
            <AppText style={styles.footnote}>
              Всё хранится на устройстве. Интернет не обязателен.
            </AppText>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  safe: { flex: 1 },
  list: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
  },
  brand: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 4, color: 'rgba(245,245,245,0.65)' },
  skip: { fontFamily: fonts.medium, fontSize: 12, color: colors.textDim },
  page: { flex: 1, justifyContent: 'center', paddingHorizontal: space.xl },
  visualWrap: { height: 330, alignItems: 'center', justifyContent: 'center' },
  visual: { width: 280, height: 280, alignItems: 'center', justifyContent: 'center' },
  blackHoleWrap: { width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  keyBadge: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(8,8,8,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(234,246,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.neon,
    shadowOpacity: 0.25,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 0 },
  },
  shield: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(10,10,10,0.9)',
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { gap: 10, paddingTop: 8 },
  kicker: { fontFamily: fonts.medium, fontSize: 10, letterSpacing: 2, color: 'rgba(234,246,255,0.55)' },
  title: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 38, letterSpacing: -1.3, color: colors.white },
  body: { fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 22, color: colors.textDim, maxWidth: 420 },
  footer: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.sm,
    gap: 12,
    alignItems: 'center',
  },
  dots: { flexDirection: 'row', gap: 7, marginBottom: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)' },
  dotActive: { width: 20, backgroundColor: 'rgba(234,246,255,0.9)' },
  footnote: { fontFamily: fonts.regular, fontSize: 10, color: colors.textFaint, textAlign: 'center' },
});
