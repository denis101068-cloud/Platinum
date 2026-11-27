import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { hashString, mulberry32 } from '@/lib/utils';

interface Props {
  id: string;
  size?: number;
  files?: number;
  root?: boolean;
}

export const PlanetBadge = memo(function PlanetBadge({ id, size = 46, files = 0, root }: Props) {
  const gradientId = `badge-${id.replace(/[^a-zA-Z0-9]/g, '')}`;
  const random = mulberry32(hashString(id));
  const spots = Array.from({ length: Math.min(5, 2 + files) }, () => ({
    x: size * (0.3 + random() * 0.4),
    y: size * (0.3 + random() * 0.4),
    r: size * (0.035 + random() * 0.055),
    o: 0.3 + random() * 0.5,
  }));

  if (root) {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 46 46">
          <Defs>
            <RadialGradient id={`${gradientId}-root`} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.7" />
              <Stop offset="0.5" stopColor="#eaf6ff" stopOpacity="0.18" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={23} cy={23} r={22} fill={`url(#${gradientId}-root)`} />
          <Circle cx={23} cy={23} r={7} fill="#ffffff" />
          <Circle cx={23} cy={23} r={10} stroke="rgba(255,255,255,0.55)" strokeWidth={0.8} fill="none" />
          <Circle cx={23} cy={23} r={17} stroke="rgba(255,255,255,0.18)" strokeWidth={0.6} strokeDasharray="1 4" fill="none" />
        </Svg>
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <RadialGradient id={gradientId} cx="34%" cy="28%" rx="76%" ry="76%">
            <Stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
            <Stop offset="0.32" stopColor="#f5f5f5" stopOpacity="0.7" />
            <Stop offset="0.62" stopColor="#8a8a8a" stopOpacity="0.4" />
            <Stop offset="1" stopColor="#0a0a0a" stopOpacity="0.9" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size * 0.48} fill={`url(#${gradientId})`} opacity={0.2} />
        <Circle cx={size / 2} cy={size / 2} r={size * 0.36} fill={`url(#${gradientId})`} />
        <Circle cx={size / 2} cy={size / 2} r={size * 0.36} stroke="rgba(255,255,255,0.22)" strokeWidth={0.6} fill="none" />
        {spots.map((spot, index) => (
          <Circle key={index} cx={spot.x} cy={spot.y} r={spot.r} fill="#ffffff" opacity={spot.o * 0.5} />
        ))}
      </Svg>
    </View>
  );
});
