import Feather from '@expo/vector-icons/Feather';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { ScanRow } from '@/components/ScanRow';
import { Screen } from '@/components/Screen';
import { useScans } from '@/db/useScans';
import type { ScanType } from '@/features/analyze/types';
import { DATE_RANGES, rangeStart, type DateRange } from '@/features/history/dateRange';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

const FILTERS: { label: string; type?: ScanType }[] = [
  { label: 'All' },
  { label: 'Events', type: 'event' },
  { label: 'Contacts', type: 'contact' },
  { label: 'Receipts', type: 'receipt' },
  { label: 'Places', type: 'place' },
  { label: 'Links', type: 'link' },
  { label: 'Text', type: 'text' },
];

export default function HistoryScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ type?: string }>();
  const [query, setQuery] = useState('');
  const [type, setType] = useState<ScanType | undefined>(() => FILTERS.find((f) => f.type === params.type)?.type);
  const [range, setRange] = useState<DateRange>('any');
  const sinceMs = rangeStart(range);
  const scans = useScans({ type, query, sinceMs });

  return (
    <Screen>
      <AppText variant="title">Scan History</AppText>

      <View style={[styles.search, { backgroundColor: colors.softFill }]}>
        <Feather name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search scans..."
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search scans"
          style={[styles.input, { color: colors.text }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => {
          const on = f.type === type;
          return (
            <Pressable
              key={f.label}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setType(f.type)}
              style={[styles.chip, { backgroundColor: on ? colors.primary : colors.softFill }]}>
              <AppText variant="caption" weight="semibold" color={on ? colors.onPrimary : colors.text}>
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.dates}>
        {DATE_RANGES.map((r) => {
          const on = r.key === range;
          return (
            <Pressable
              key={r.key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setRange(r.key)}
              style={[styles.date, { borderColor: on ? colors.primary : colors.border }]}>
              <AppText variant="caption" weight={on ? 'bold' : 'regular'} color={on ? colors.primary : colors.textMuted}>
                {r.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {scans.length ? (
        scans.map((s) => <ScanRow key={s.id} scan={s} />)
      ) : query || type || range !== 'any' ? (
        <EmptyState icon="search" title="No matches" message="Try another word or filter." />
      ) : (
        <EmptyState icon="clock" title="Nothing here yet" message="Your scans are saved on this phone and will show up here." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.sm, paddingHorizontal: 12, minHeight: 48 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 10 },
  chips: { gap: 8 },
  dates: { flexDirection: 'row', gap: 6 },
  date: { flex: 1, alignItems: 'center', borderWidth: 1, borderRadius: radius.sm, minHeight: 34, justifyContent: 'center' },
  chip: { borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
});
