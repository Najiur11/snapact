import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { ScanRow } from '@/components/ScanRow';
import { Screen } from '@/components/Screen';
import { useScans } from '@/db/useScans';

export default function FavoritesScreen() {
  const scans = useScans({ favoritesOnly: true });
  return (
    <Screen>
      <AppText variant="title">Favorites</AppText>
      {scans.length ? (
        scans.map((s) => <ScanRow key={s.id} scan={s} />)
      ) : (
        <EmptyState icon="heart" title="No favorites yet" message="Tap the star on any scan to keep it here." />
      )}
    </Screen>
  );
}
