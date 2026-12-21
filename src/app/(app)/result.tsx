// Result / review screen: shows what the AI found, lets the user correct it, then act on it.
import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { GradientButton } from '@/components/GradientButton';
import { OutlineButton } from '@/components/OutlineButton';
import { Screen } from '@/components/Screen';
import { IconButton, ScreenHeader } from '@/components/ScreenHeader';
import { deleteScan, findDuplicate, requeue, setAction, setFavorite, updateResult } from '@/db/scans';
import { useScan } from '@/db/useScans';
import { copyText, shareResult, suggestionsFor, type Outcome } from '@/features/actions/actions';
import { deleteCalendarEvent, deleteContact } from '@/features/actions/direct';
import { fieldsFor, getField, isLowConfidence, setField } from '@/features/actions/fields';
import { errorMessage, type AnalyzeErrorKind } from '@/features/analyze/api';
import { TYPE_LABEL, type AnalyzeResult } from '@/features/analyze/types';
import { runQueue } from '@/features/queue/queue';
import type { FeatherName } from '@/lib/icons';
import { confirmAsync, notify } from '@/lib/notify';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, gradient, radius } from '@/theme/tokens';

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const scan = useScan(id);
  const { colors } = useAppTheme();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<AnalyzeResult | null>(null);
  const [showPhoto, setShowPhoto] = useState(false);
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const duplicate = useMemo(() => (scan ? findDuplicate(scan) : null), [scan]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!scan) {
    return (
      <Screen>
        <ScreenHeader back />
        <AppText>This scan no longer exists.</AppText>
      </Screen>
    );
  }

  if (scan.status !== 'done' || !scan.result) {
    const failed = scan.status === 'failed';
    return (
      <Screen>
        <ScreenHeader back title="Scan" />
        <Image source={{ uri: scan.imageUri }} style={styles.photo} contentFit="cover" />
        <AppText variant="heading">{failed ? 'Could not read this photo' : 'Waiting to be analysed'}</AppText>
        <AppText muted>{errorMessage((scan.error ?? (failed ? 'failed' : 'network')) as AnalyzeErrorKind)}</AppText>
        {scan.errorDetail ? (
          <AppText variant="caption" muted selectable>
            Details: {scan.errorDetail}
          </AppText>
        ) : null}
        <GradientButton
          label="Try Again Now"
          icon={<Feather name="refresh-ccw" size={18} color="#FFFFFF" />}
          onPress={() => {
            requeue(scan.id);
            void runQueue();
          }}
        />
        <OutlineButton danger icon="trash-2" label="Delete Scan" onPress={() => remove(scan.id)} />
      </Screen>
    );
  }

  const result = editing && draft ? draft : scan.result;
  const [primary, ...more] = suggestionsFor(result);
  const low = result.confidence < 0.6 || result.lowConfidenceFields.length > 0;

  // Runs an action; shows the confirmed outcome, and remembers anything that can be undone.
  const act = async (fn: () => Promise<Outcome>) => {
    if (busy) return;
    setBusy(true);
    try {
      const outcome = await fn();
      if (outcome) setToast(outcome.message);
      if (outcome?.undo) setAction(scan.id, outcome.undo);
    } catch {
      notify('That did not work', 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    const a = scan.action;
    if (!a) return;
    try {
      if (a.kind === 'calendar') await deleteCalendarEvent(a.ref);
      else await deleteContact(a.ref);
      setToast(a.kind === 'calendar' ? 'Event removed from your calendar.' : 'Contact removed from your phone.');
    } catch {
      // Already deleted by hand in the other app: nothing left to undo.
      setToast('It was already removed.');
    }
    setAction(scan.id, null);
  };

  const startEdit = () => {
    setDraft(scan.result);
    setEditing(true);
  };
  const saveEdit = () => {
    if (draft) updateResult(scan.id, draft);
    setEditing(false);
    setToast('Changes saved.');
  };

  return (
    <Screen>
      <ScreenHeader
        back
        right={
          <IconButton
            icon="star"
            label={scan.favorite ? 'Remove from favorites' : 'Add to favorites'}
            color={scan.favorite ? colors.primary : colors.text}
            onPress={() => setFavorite(scan.id, !scan.favorite)}
          />
        }
      />

      <View style={[styles.pill, { backgroundColor: colors.softFill }]}>
        <AppText variant="label" weight="bold" color={colors.primary}>
          {TYPE_LABEL[result.type]} Detected
        </AppText>
        <AppText variant="caption" color={colors.primary}>
          {Math.round(result.confidence * 100)}% Confidence
        </AppText>
      </View>

      {duplicate ? (
        <View style={[styles.warn, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <Feather name="copy" size={18} color={colors.primary} />
          <View style={styles.flex}>
            <AppText variant="caption" weight="bold">
              {duplicate.reason === 'photo' ? 'You scanned this photo before' : 'You already have this'}
            </AppText>
            <AppText variant="caption" muted>
              {duplicate.scan.title ?? 'Earlier scan'} · {new Date(duplicate.scan.createdAt).toLocaleDateString()}
            </AppText>
          </View>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push({ pathname: '/result', params: { id: duplicate.scan.id } })}>
            <AppText variant="caption" weight="bold" color={colors.primary}>
              Open
            </AppText>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Delete this new scan" hitSlop={8} onPress={() => remove(scan.id)}>
            <AppText variant="caption" weight="bold" color={colors.primary}>
              Delete new
            </AppText>
          </Pressable>
        </View>
      ) : null}

      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.poster}>
        <AppText variant="heading" color="#FFFFFF" style={styles.center}>
          {result.title}
        </AppText>
        <AppText variant="caption" color="#FFFFFFDD" style={styles.center}>
          {result.summary}
        </AppText>
      </LinearGradient>

      {low ? (
        <View style={[styles.warn, { borderColor: colors.primary, backgroundColor: colors.softFill }]}>
          <Feather name="alert-circle" size={18} color={colors.primary} />
          <AppText variant="caption" style={styles.flex}>
            Please check the highlighted details before saving. AI can misread photos.
          </AppText>
        </View>
      ) : null}

      <View style={styles.fields}>
        {fieldsFor(result.type).map((def) => {
          const value = getField(result, def);
          const flagged = isLowConfidence(result, def);
          if (!editing && !value) return null;
          return (
            <View
              key={def.path}
              style={[styles.kv, flagged && { borderColor: colors.primary, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.sm, padding: 8 }]}>
              <Feather name={def.icon} size={22} color={colors.primary} />
              <View style={styles.flex}>
                <AppText variant="caption" muted>
                  {def.label}
                  {flagged ? '  · check this' : ''}
                </AppText>
                {editing ? (
                  <TextInput
                    value={value}
                    onChangeText={(t) => setDraft((d) => (d ? setField(d, def, t) : d))}
                    multiline={def.multiline}
                    keyboardType={def.numeric ? 'decimal-pad' : 'default'}
                    accessibilityLabel={def.label}
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
                  />
                ) : (
                  <AppText variant="label" weight="bold" selectable>
                    {value}
                  </AppText>
                )}
              </View>
              {!editing ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Copy ${def.label}`}
                  hitSlop={8}
                  style={styles.copyBtn}
                  onPress={() => act(() => copyText(value, def.label))}>
                  <Feather name="copy" size={17} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {result.type === 'receipt' && result.receipt?.items.length ? (
          <View style={[styles.items, { borderColor: colors.border }]}>
            {result.receipt.items.map((it, i) => (
              <View key={`${it.name}-${i}`} style={styles.itemRow}>
                <AppText style={styles.flex}>
                  {it.quantity ? `${it.quantity} × ` : ''}
                  {it.name}
                </AppText>
                <AppText weight="semibold">{it.price !== null ? it.price.toFixed(2) : ''}</AppText>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {editing ? (
        <View style={styles.two}>
          <View style={styles.flex}>
            <OutlineButton label="Cancel" onPress={() => setEditing(false)} />
          </View>
          <View style={styles.flex}>
            <GradientButton label="Save" icon={<Feather name="check" size={18} color="#FFFFFF" />} onPress={saveEdit} />
          </View>
        </View>
      ) : (
        <>
          <GradientButton
            label={primary.label}
            icon={<Feather name={primary.icon} size={18} color="#FFFFFF" />}
            onPress={() => act(primary.run)}
          />
          {toast ? (
            <AppText variant="caption" color={colors.primary} style={styles.center} accessibilityLiveRegion="polite">
              {toast}
            </AppText>
          ) : null}
          {scan.action ? (
            <View style={[styles.warn, { borderColor: colors.border, backgroundColor: colors.card }]}>
              <Feather name="check-circle" size={18} color={colors.primary} />
              <AppText variant="caption" style={styles.flex}>
                {scan.action.kind === 'calendar' ? 'Saved in your calendar.' : 'Saved in your contacts.'}
              </AppText>
              <Pressable accessibilityRole="button" accessibilityLabel="Undo" hitSlop={8} onPress={undo}>
                <AppText variant="caption" weight="bold" color={colors.primary}>
                  Undo
                </AppText>
              </Pressable>
            </View>
          ) : null}
          {more.length ? (
            <View style={styles.chips}>
              {more.map((sug) => (
                <Pressable
                  key={sug.key}
                  accessibilityRole="button"
                  onPress={() => act(sug.run)}
                  style={[styles.chip, { borderColor: colors.border, backgroundColor: colors.card }]}>
                  <Feather name={sug.icon} size={15} color={colors.primary} />
                  <AppText variant="caption" weight="semibold">
                    {sug.label}
                  </AppText>
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={styles.two}>
            <View style={styles.flex}>
              <OutlineButton icon="share" label="Share" onPress={() => act(() => shareResult(result))} />
            </View>
            <View style={styles.flex}>
              <OutlineButton icon="edit-2" label="Edit" onPress={startEdit} />
            </View>
          </View>
          <View style={styles.links}>
            <SmallLink icon="image" label={showPhoto ? 'Hide photo' : 'View photo'} onPress={() => setShowPhoto((s) => !s)} />
            <SmallLink icon="trash-2" label="Delete" danger onPress={() => remove(scan.id)} />
          </View>
          {showPhoto ? <Image source={{ uri: scan.imageUri }} style={styles.photo} contentFit="contain" accessibilityLabel="Original photo" /> : null}
        </>
      )}
    </Screen>
  );
}

async function remove(id: string) {
  const ok = await confirmAsync('Delete this scan?', 'The scan and its photo will be removed from this phone.', 'Delete');
  if (!ok) return;
  deleteScan(id);
  if (router.canGoBack()) router.back();
  else router.replace('/home');
}

function SmallLink({ icon, label, onPress, danger }: { icon: FeatherName; label: string; onPress: () => void; danger?: boolean }) {
  const { colors, scheme } = useAppTheme();
  const color = danger ? (scheme === 'dark' ? '#FB7185' : colors.danger) : colors.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.small} hitSlop={6}>
      <Feather name={icon} size={16} color={color} />
      <AppText variant="caption" weight="semibold" color={color}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'center', alignItems: 'center', borderRadius: radius.lg, paddingHorizontal: 22, paddingVertical: 6 },
  poster: { borderRadius: radius.md, paddingVertical: 22, paddingHorizontal: 16, gap: 6 },
  center: { textAlign: 'center' },
  warn: { flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1, borderRadius: radius.sm, padding: 10 },
  fields: { gap: 14 },
  kv: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1 },
  input: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 8, fontFamily: fonts.semibold, fontSize: 15, marginTop: 4 },
  items: { borderTopWidth: 1, paddingTop: 10, gap: 6 },
  itemRow: { flexDirection: 'row', gap: 10 },
  two: { flexDirection: 'row', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: 14, minHeight: 40 },
  copyBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  small: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  photo: { width: '100%', height: 260, borderRadius: radius.md, backgroundColor: '#000000' },
});
