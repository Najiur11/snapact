// App entry. Plays the launch intro (unless switched off in Settings), then opens
// onboarding the first time and Home after that.
import { Redirect, router } from 'expo-router';
import { useCallback, useState } from 'react';

import { IntroCinematic } from '@/components/IntroCinematic';
import { isHandlingShare } from '@/features/share/shareInbox';
import { isIntroEnabled } from '@/lib/intro';
import { isOnboarded } from '@/lib/onboarding';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function Index() {
  const { colors } = useAppTheme();
  const [target] = useState<'/home' | '/onboarding'>(() => (isOnboarded() ? '/home' : '/onboarding'));
  const [playIntro] = useState(isIntroEnabled);
  // A photo shared into the app opens the preview itself; the intro must not navigate over it.
  const done = useCallback(() => {
    if (!isHandlingShare()) router.replace(target);
  }, [target]);

  if (!playIntro) return <Redirect href={target} />;
  return <IntroCinematic nextBackground={colors.background} onDone={done} />;
}
