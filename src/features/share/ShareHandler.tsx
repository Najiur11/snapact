import { useShareIntentContext } from 'expo-share-intent';
import { useEffect } from 'react';

import { openPreview } from '@/features/capture/openPreview';
import { prepareImage } from '@/features/capture/prepareImage';
import { notify } from '@/lib/notify';
import { setHandlingShare, toFileUri } from './shareInbox';

/** Opens a photo shared into SnapAct on the preview screen. Renders nothing. */
export function ShareHandler() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();

  useEffect(() => {
    if (!hasShareIntent) return;
    const file = shareIntent.files?.find((f) => f.mimeType.startsWith('image/'));
    resetShareIntent();
    if (!file) {
      notify('Only photos can be shared', 'Share a picture to SnapAct to scan it.');
      return;
    }
    setHandlingShare(true);
    prepareImage(toFileUri(file.path), file.width, file.height)
      .then((image) => openPreview(image, 'share')) // stays "handling" so the intro never navigates over the preview
      .catch(() => {
        setHandlingShare(false);
        notify('Could not open the photo', 'Please try another picture.');
      });
  }, [hasShareIntent, shareIntent, resetShareIntent]);

  return null;
}
