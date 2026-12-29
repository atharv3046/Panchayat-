import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/primary-button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-view';
import { TicketCard } from '@/components/ui/ticket-card';
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import { createTicket, listTickets } from '@/lib/tickets';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type Ticket,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from '@/types/database';

export default function TicketsListScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TicketCategory>('all');

  // Create ticket modal state (without AI)
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TicketCategory>('plumbing');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [isPrivate, setIsPrivate] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await listTickets(profile, isDemoMode);
      setTickets(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, profile, t.common.errorMessage]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((item) => {
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.ticket_number.toLowerCase().includes(q) ||
        item.flat_number.toLowerCase().includes(q);
      return matchStatus && matchCategory && matchQuery;
    });
  }, [categoryFilter, query, statusFilter, tickets]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('plumbing');
    setPriority('medium');
    setIsPrivate(false);
    setFormError('');
  };

  const handleCreate = async () => {
    if (!profile) return;
    if (!title.trim() || !description.trim()) {
      setFormError(t.tickets.errRequired);
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const created = await createTicket(
        {
          title,
          description,
          category,
          priority,
          is_private: isPrivate,
        },
        profile,
        isDemoMode
      );
      setModalOpen(false);
      resetForm();
      setTickets((prev) => [created, ...prev]);
      router.push({ pathname: '/tickets/[id]', params: { id: created.id } });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (profile?.role === 'security') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              tintColor={theme.text}
              size={24}
            />
            <Text style={[styles.backText, { color: theme.text }]}>{t.common.back}</Text>
          </Pressable>
          <EmptyState
            title={t.tickets.restrictedTitle}
            message={t.tickets.restrictedBody}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => router.back()}
              style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              accessibilityLabel={t.common.back}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                tintColor={theme.text}
                size={22}
              />
            </Pressable>
            <View style={styles.headerCopy}>
              <Text style={[styles.title, { color: theme.text }]}>{t.tickets.title}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.tickets.subtitle}
              </Text>
            </View>
          </View>

          {profile?.role !== 'staff' ? (
            <PrimaryButton
              label={`+  ${t.tickets.newTicket}`}
              onPress={() => setModalOpen(true)}
            />
          ) : null}

          {/* Search box */}
          <View
            style={[
              styles.searchBox,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              tintColor={theme.textSecondary}
              size={20}
            />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.tickets.searchPlaceholder}
              placeholderTextColor="#94A3B8"
              style={[styles.searchInput, { color: theme.text }]}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <SymbolView
                  name={{ ios: 'xmark.circle.fill', android: 'close', web: 'close' }}
                  tintColor={theme.textSecondary}
                  size={20}
                />
              </Pressable>
            ) : null}
          </View>

          {/* Status Filter Chips */}
          <View style={styles.filterBlock}>
            <Text style={[styles.filterLabel, { color: theme.textSecondary }]}>
              {t.tickets.statusLabel.toUpperCase()}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {(['all', ...TICKET_STATUSES] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <Pressable
                    key={status}
                    onPress={() => setStatusFilter(status)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.navyCard : theme.surface,
                        borderColor: active ? theme.navyCard : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? '#FFFFFF' : theme.text },
                      ]}>
                      {status === 'all' ? t.tickets.all : t.tickets.status[status]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Category Filter Chips */}
          <View style={styles.filterBlock}>
            <Text style={[styles.filterLabel, { color: theme.textSecondary }]}>
              {t.tickets.categoryLabel.toUpperCase()}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
              {(['all', ...TICKET_CATEGORIES] as const).map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategoryFilter(cat)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.primary : theme.surface,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? '#FFFFFF' : theme.text },
                      ]}>
                      {cat === 'all' ? t.tickets.all : t.tickets.category[cat]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* States & Ticket Cards */}
          {loading ? <LoadingState /> : null}
          {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}
          {!loading && !errorMsg && filtered.length === 0 ? (
            <EmptyState
              title={t.tickets.emptyTitle}
              message={t.tickets.emptyMessage}
              actionLabel={
                statusFilter !== 'all' || categoryFilter !== 'all' || query
                  ? t.tickets.all
                  : profile?.role !== 'staff'
                    ? t.tickets.newTicket
                    : undefined
              }
              onAction={() => {
                if (statusFilter !== 'all' || categoryFilter !== 'all' || query) {
                  setStatusFilter('all');
                  setCategoryFilter('all');
                  setQuery('');
                } else if (profile?.role !== 'staff') {
                  setModalOpen(true);
                }
              }}
            />
          ) : null}

          {!loading && !errorMsg && filtered.length > 0 ? (
            <View style={styles.list}>
              <Text style={[styles.countText, { color: theme.textSecondary }]}>
                {filtered.length} {t.tickets.totalLabel}
              </Text>
              {filtered.map((item) => (
                <TicketCard
                  key={item.id}
                  ticket={item}
                  onPress={() => router.push({ pathname: '/tickets/[id]', params: { id: item.id } })}
                />
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Create Ticket Modal (Manual / No AI) */}
      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.backdrop}>
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surface }]}
            onPress={() => {}}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.sheetInner}>
                <View style={styles.sheetHeader}>
                  <Text style={[styles.sheetTitle, { color: theme.text }]}>
                    {t.tickets.createTitle}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setModalOpen(false);
                      resetForm();
                    }}
                    hitSlop={10}>
                    <SymbolView
                      name={{ ios: 'xmark.circle.fill', android: 'close', web: 'close' }}
                      tintColor={theme.textSecondary}
                      size={26}
                    />
                  </Pressable>
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: theme.text }]}>
                    {t.tickets.titleField}
                  </Text>
                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder={t.tickets.titlePlaceholder}
                    placeholderTextColor="#94A3B8"
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: theme.text }]}>
                    {t.tickets.descField}
                  </Text>
                  <TextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder={t.tickets.descPlaceholder}
                    placeholderTextColor="#94A3B8"
                    multiline
                    numberOfLines={4}
                    style={[
                      styles.input,
                      styles.textArea,
                      {
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: theme.text }]}>
                    {t.tickets.categoryLabel}
                  </Text>
                  <View style={styles.wrapRow}>
                    {TICKET_CATEGORIES.map((cat) => {
                      const active = category === cat;
                      return (
                        <Pressable
                          key={cat}
                          onPress={() => setCategory(cat)}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: active ? theme.navyCard : theme.background,
                              borderColor: active ? theme.navyCard : theme.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.chipText,
                              { color: active ? '#FFFFFF' : theme.text },
                            ]}>
                            {t.tickets.category[cat]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: theme.text }]}>
                    {t.tickets.priorityLabel}
                  </Text>
                  <View style={styles.wrapRow}>
                    {TICKET_PRIORITIES.map((prio) => {
                      const active = priority === prio;
                      return (
                        <Pressable
                          key={prio}
                          onPress={() => setPriority(prio)}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: active ? theme.primary : theme.background,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.chipText,
                              { color: active ? '#FFFFFF' : theme.text },
                            ]}>
                            {t.tickets.priority[prio]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View
                  style={[
                    styles.toggleRow,
                    { backgroundColor: theme.background, borderColor: theme.border },
                  ]}>
                  <View style={styles.toggleCopy}>
                    <Text style={[styles.fieldLabel, { color: theme.text }]}>
                      {t.tickets.privateToggle}
                    </Text>
                    <Text style={[styles.toggleHint, { color: theme.textSecondary }]}>
                      {t.tickets.privateHint}
                    </Text>
                  </View>
                  <Switch
                    value={isPrivate}
                    onValueChange={setIsPrivate}
                    trackColor={{ true: theme.primary, false: theme.border }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {formError ? (
                  <Text style={[styles.errorText, { color: theme.danger }]}>{formError}</Text>
                ) : null}

                <PrimaryButton
                  label={saving ? t.common.loading : t.tickets.submit}
                  onPress={handleCreate}
                  disabled={saving}
                />
              </View>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  scroll: {
    padding: Spacing.three,
    paddingBottom: Spacing.six,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: TouchTarget,
  },
  backText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: '700',
  },
  iconBtn: {
    width: TouchTarget - 4,
    height: TouchTarget - 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: FontSize.title,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  searchBox: {
    minHeight: TouchTarget,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.body,
    paddingVertical: 10,
  },
  filterBlock: {
    gap: 8,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  chipsRow: {
    gap: Spacing.two,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: FontSize.small,
    fontWeight: '700',
  },
  list: {
    gap: Spacing.two + 4,
  },
  countText: {
    fontSize: FontSize.small,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: '90%',
    paddingHorizontal: Spacing.three + 4,
    paddingTop: Spacing.three + 4,
    paddingBottom: Spacing.four,
  },
  sheetInner: {
    gap: Spacing.three,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  sheetTitle: {
    fontSize: FontSize.heading,
    fontWeight: '800',
    flex: 1,
  },
  field: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  input: {
    minHeight: TouchTarget,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    fontSize: FontSize.body,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  toggleRow: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  toggleCopy: {
    flex: 1,
    gap: 2,
  },
  toggleHint: {
    fontSize: FontSize.small,
    lineHeight: 20,
  },
  errorText: {
    fontSize: FontSize.small,
    fontWeight: '700',
  },
});
