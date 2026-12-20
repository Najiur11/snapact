// "AI Vision Awakening": the launch animation (about 3.5 s, always dark).
//   1  0.0–0.6 s  a glow wakes up in the dark, sparks drift out
//   2  0.6–1.45 s the logo's four scan brackets open into a camera frame; a scan beam sweeps down
//   3  1.4–2.3 s  the logo's lightning bolt sparks (with a light haptic tap) and an energy ring spreads
//   4  2.1–3.0 s  brackets + bolt glide into place and become the real SnapAct logo; the tagline rises
//   5  3.0–3.5 s  a circle in the next screen's colour opens over everything, so the hand-off is seamless
// Everything runs on the native UI thread (useNativeDriver), so it stays smooth even while JS is busy.
// "Skip" ends it at once; with "Remove animations" (reduce motion) on, only the logo fades in.
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';

const IMG = {
  ambient: require('@/assets/images/intro/intro-ambient.png'),
  core: require('@/assets/images/intro/intro-core.png'),
  particle: require('@/assets/images/intro/intro-particle.png'),
  beam: require('@/assets/images/intro/intro-beam.png'),
  bolt: require('@/assets/images/intro/intro-bolt.png'),
  tl: require('@/assets/images/intro/intro-corner-tl.png'),
  tr: require('@/assets/images/intro/intro-corner-tr.png'),
  bl: require('@/assets/images/intro/intro-corner-bl.png'),
  br: require('@/assets/images/intro/intro-corner-br.png'),
  logo: require('@/assets/images/logo-full-dark.png'),
};

const BG = '#160A08';
const ORANGE = '#FF6A00';

// Geometry of logo-full-dark.png, in pixels of the original logo artwork, so the brackets and
// bolt land exactly on top of the logo's own icon before the logo fades in.
const LOGO_W = 1439; // width of the cropped logo
const LOGO_H = 480;
const ICON_DX = 235 - LOGO_W / 2; // icon centre relative to the logo centre
const ICON_DY = 216 - LOGO_H / 2;
const SYMBOL_SIDE = 319; // the brackets+bolt sprites cover this square

const PARTICLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 2) * 0.2;
  const dist = 110 + (i % 3) * 45;
  return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, start: (i % 4) * 0.07, size: 8 + (i % 3) * 4 };
});

type Props = {
  /** Background colour of the screen shown next (the closing circle uses it). */
  nextBackground: string;
  onDone: () => void;
};

export function IntroCinematic({ nextBackground, onDone }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // One 0→1 value per part of the story.
  const [v] = useState(() => ({
    core: new Animated.Value(0),
    sparks: new Animated.Value(0),
    frame: new Animated.Value(0),
    beam: new Animated.Value(0),
    bolt: new Animated.Value(0),
    wave: new Animated.Value(0),
    morph: new Animated.Value(0),
    logo: new Animated.Value(0),
    tag: new Animated.Value(0),
    exit: new Animated.Value(0),
  }));
  const finished = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (finished.current) return;
      finished.current = true;
      onDone();
    };
    const run = (value: Animated.Value, delay: number, duration: number, easing = Easing.out(Easing.cubic)) =>
      Animated.timing(value, { toValue: 1, delay, duration, easing, useNativeDriver: true });

    let anim: Animated.CompositeAnimation | null = null;
    let haptic: ReturnType<typeof setTimeout> | undefined;
    // Safety net: never trap the user on the intro, whatever happens.
    const safety = setTimeout(finish, 6000);

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (finished.current) return;
        if (reduce) {
          v.morph.setValue(1);
          anim = Animated.parallel([run(v.logo, 0, 300), run(v.tag, 0, 300), run(v.exit, 1300, 300, Easing.in(Easing.cubic))]);
        } else {
          anim = Animated.parallel([
            run(v.core, 0, 650),
            run(v.sparks, 200, 2600, Easing.out(Easing.quad)),
            run(v.frame, 600, 600, Easing.out(Easing.back(1.4))),
            run(v.beam, 750, 700, Easing.inOut(Easing.quad)),
            run(v.bolt, 1400, 450, Easing.out(Easing.back(2))),
            run(v.wave, 1500, 800),
            run(v.morph, 2100, 600, Easing.inOut(Easing.cubic)),
            run(v.logo, 2400, 450),
            run(v.tag, 2600, 450),
            run(v.exit, 3000, 500, Easing.in(Easing.cubic)),
          ]);
          haptic = setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}), 1450);
        }
        anim.start(({ finished: done }) => done && finish());
      });

    return () => {
      clearTimeout(safety);
      clearTimeout(haptic);
      anim?.stop();
    };
  }, [v, onDone]);

  const skip = () => {
    finished.current = true;
    onDone();
  };

  // Sizes that adapt to the phone.
  const sprite = Math.min(width * 0.56, 230); // brackets + bolt square
  const logoW = Math.min(width * 0.78, 320);
  const logoH = (logoW * LOGO_H) / LOGO_W;
  const k = logoW / LOGO_W; // artwork px → screen px
  const cx = width / 2;
  const cy = height / 2 - 20;
  const circle = Math.hypot(width, height) * 2;

  const coreScale = v.core.interpolate({ inputRange: [0, 1], outputRange: [0.04, 1] });
  const coreFade = Animated.multiply(v.core, v.morph.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }));
  const groupScale = v.frame.interpolate({ inputRange: [0, 1], outputRange: [0.22, 1] });
  const morphScale = v.morph.interpolate({ inputRange: [0, 1], outputRange: [1, (SYMBOL_SIDE * k) / sprite] });
  const groupX = v.morph.interpolate({ inputRange: [0, 1], outputRange: [0, ICON_DX * k] });
  const groupY = v.morph.interpolate({ inputRange: [0, 1], outputRange: [0, ICON_DY * k] });
  const groupOpacity = Animated.multiply(
    v.frame.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
    v.logo.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
  );

  const at = (size: number) => ({ position: 'absolute' as const, left: cx - size / 2, top: cy - size / 2, width: size, height: size });

  return (
    <View style={styles.root} accessibilityLabel="SnapAct intro">
      <StatusBar style="light" />

      {/* 1 · the glow wakes up */}
      <Animated.View style={[at(width * 1.6), { opacity: v.core }]}>
        <Image source={IMG.ambient} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={[at(280), { opacity: coreFade, transform: [{ scale: coreScale }] }]}>
        <Image source={IMG.core} style={StyleSheet.absoluteFill} />
      </Animated.View>
      {PARTICLES.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            at(p.size),
            {
              opacity: v.sparks.interpolate({ inputRange: [p.start, p.start + 0.15, 1], outputRange: [0, 0.9, 0], extrapolate: 'clamp' }),
              transform: [
                { translateX: v.sparks.interpolate({ inputRange: [p.start, 1], outputRange: [0, p.dx], extrapolate: 'clamp' }) },
                { translateY: v.sparks.interpolate({ inputRange: [p.start, 1], outputRange: [0, p.dy], extrapolate: 'clamp' }) },
              ],
            },
          ]}>
          <Image source={IMG.particle} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ))}

      {/* 3 · energy ring */}
      <Animated.View
        style={[
          at(200),
          styles.ring,
          {
            opacity: v.wave.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.9, 0] }),
            transform: [{ scale: v.wave.interpolate({ inputRange: [0, 1], outputRange: [0.6, 3.2] }) }],
          },
        ]}
      />

      {/* 2 + 3 + 4 · the logo's brackets and bolt, which glide into the logo */}
      <Animated.View
        style={[
          at(sprite),
          { opacity: groupOpacity, transform: [{ translateX: groupX }, { translateY: groupY }, { scale: groupScale }, { scale: morphScale }] },
        ]}>
        <Image source={IMG.tl} style={StyleSheet.absoluteFill} />
        <Image source={IMG.tr} style={StyleSheet.absoluteFill} />
        <Image source={IMG.bl} style={StyleSheet.absoluteFill} />
        <Image source={IMG.br} style={StyleSheet.absoluteFill} />
        <Animated.View
          style={{
            position: 'absolute',
            left: sprite * 0.07,
            width: sprite * 0.86,
            height: 28,
            top: sprite / 2 - 14,
            opacity: v.beam.interpolate({ inputRange: [0, 0.12, 0.85, 1], outputRange: [0, 1, 1, 0] }),
            transform: [{ translateY: v.beam.interpolate({ inputRange: [0, 1], outputRange: [-sprite * 0.36, sprite * 0.36] }) }],
          }}>
          <Image source={IMG.beam} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: v.bolt.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
              transform: [{ scale: v.bolt.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.3, 1.15, 1] }) }],
            },
          ]}>
          <Image source={IMG.bolt} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </Animated.View>

      {/* 4 · the real logo and tagline */}
      <Animated.View
        style={{
          position: 'absolute',
          left: cx - logoW / 2,
          top: cy - logoH / 2,
          width: logoW,
          height: logoH,
          opacity: v.logo,
          transform: [{ scale: v.logo.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }],
        }}>
        <Image source={IMG.logo} style={StyleSheet.absoluteFill} contentFit="contain" accessibilityLabel="SnapAct" />
      </Animated.View>
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: cy + logoH / 2 + 18,
          alignItems: 'center',
          opacity: v.tag,
          transform: [{ translateY: v.tag.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
        }}>
        <AppText variant="label" color="#FFE6DC">
          Snap a Photo. Make It Happen.
        </AppText>
      </Animated.View>

      {/* 5 · the next screen opens from the centre */}
      <Animated.View
        pointerEvents="none"
        style={[
          at(circle),
          { borderRadius: circle / 2, backgroundColor: nextBackground },
          {
            // Fully hidden until the exit starts, so the tiny starting circle never shows as a dot.
            opacity: v.exit.interpolate({ inputRange: [0, 0.02], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ scale: v.exit.interpolate({ inputRange: [0, 1], outputRange: [0.001, 1] }) }],
          },
        ]}
      />

      <Animated.View
        style={[styles.skipWrap, { top: insets.top + 10, opacity: v.exit.interpolate({ inputRange: [0, 0.3], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Skip intro" onPress={skip} hitSlop={8} style={styles.skip}>
          <AppText variant="caption" weight="semibold" color="#FFE6DC">
            Skip
          </AppText>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG, overflow: 'hidden' },
  ring: { borderRadius: 100, borderWidth: 3, borderColor: ORANGE },
  skipWrap: { position: 'absolute', right: 16 },
  skip: {
    minHeight: 40,
    minWidth: 64,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
