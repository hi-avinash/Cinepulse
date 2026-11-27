import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Image, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Dialog,
  IconButton,
  Portal,
  SegmentedButtons,
  Snackbar,
  Text,
  useTheme,
} from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import { useWatchlist } from '../../context/WatchlistContext';
import type { WatchlistItem, WatchStatus } from '../../types/show';

type FilterValue = 'all' | WatchStatus;

const STATUS_LABELS: Record<WatchStatus, string> = {
  want_to_watch: 'Want to Watch',
  watching: 'Watching',
  completed: 'Completed',
};

const NEXT_STATUS: Record<WatchStatus, WatchStatus> = {
  want_to_watch: 'watching',
  watching: 'completed',
  completed: 'want_to_watch',
};

export default function WatchlistScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { isLiveFirebase } = useAuth();
  const { items, loading, stats, updateItem, removeShow } = useWatchlist();

  const [filter, setFilter] = useState<FilterValue>('all');
  const [confirmDelete, setConfirmDelete] = useState<WatchlistItem | null>(null);
  const [snackMsg, setSnackMsg] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((entry) => entry.status === filter);
  }, [items, filter]);

  const handleCycleStatus = async (item: WatchlistItem) => {
    const nextStatus = NEXT_STATUS[item.status];
    try {
      await updateItem({ ...item, status: nextStatus });
      setSnackMsg(`Marked "${item.title}" as ${STATUS_LABELS[nextStatus]}.`);
    } catch (err) {
      setSnackMsg(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    try {
      await removeShow(target.showId);
      setSnackMsg(`Removed "${target.title}" from watchlist.`);
    } catch (err) {
      setSnackMsg(err instanceof Error ? err.message : 'Failed to remove item.');
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <View style={styles.headerArea}>
        <View style={styles.maxWidthWrap}>
          <View style={styles.titleRow}>
            <View>
              <Text variant="titleLarge" style={styles.title}>
                My Watchlist
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {isLiveFirebase
                  ? 'Real-time Cloud Firestore sync active'
                  : 'Local Demo Firestore storage active'}
              </Text>
            </View>
            <Chip icon="bookmark-check" compact>
              {stats.total} Saved
            </Chip>
          </View>

          <SegmentedButtons
            value={filter}
            onValueChange={(value) => setFilter(value as FilterValue)}
            buttons={[
              { value: 'all', label: `All (${stats.total})` },
              { value: 'watching', label: `Watching (${stats.watching})` },
              { value: 'want_to_watch', label: `Queue (${stats.wantToWatch})` },
              { value: 'completed', label: `Done (${stats.completed})` },
            ]}
          />
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => String(item.showId)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="playlist-plus"
                size={56}
                color={theme.colors.onSurfaceVariant}
              />
              <Text variant="titleMedium" style={styles.emptyTitle}>
                No shows in this list yet
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}
              >
                Explore Discover or Search and tap the bookmark icon to sync shows here.
              </Text>
              <Button
                mode="contained"
                onPress={() => router.push('/(tabs)')}
                style={{ marginTop: 8 }}
              >
                Browse Discover
              </Button>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.maxWidthWrap}>
              <Card
                mode="elevated"
                onPress={() => router.push(`/show/${item.showId}`)}
                style={[styles.card, { backgroundColor: theme.colors.surface }]}
              >
                <View style={styles.cardRow}>
                  <View
                    style={[styles.posterWrap, { backgroundColor: theme.colors.surfaceVariant }]}
                  >
                    {item.posterUrl ? (
                      <Image
                        source={{ uri: item.posterUrl }}
                        style={styles.poster}
                        resizeMode="cover"
                      />
                    ) : (
                      <MaterialCommunityIcons
                        name="television"
                        size={30}
                        color={theme.colors.onSurfaceVariant}
                      />
                    )}
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.cardHeader}>
                      <Text variant="titleMedium" numberOfLines={1} style={styles.cardTitle}>
                        {item.title}
                      </Text>
                      <IconButton
                        icon="delete-outline"
                        iconColor={theme.colors.error}
                        size={20}
                        onPress={() => setConfirmDelete(item)}
                        style={{ margin: -6 }}
                      />
                    </View>

                    <View style={styles.badgesRow}>
                      <Chip
                        compact
                        onPress={() => handleCycleStatus(item)}
                        icon="swap-horizontal"
                        style={{ backgroundColor: theme.colors.primaryContainer }}
                        textStyle={{ color: theme.colors.onPrimaryContainer, fontSize: 11 }}
                      >
                        {STATUS_LABELS[item.status]}
                      </Chip>
                      {item.userRating > 0 ? (
                        <Chip compact icon="star" style={styles.ratingChip}>
                          {item.userRating}/5
                        </Chip>
                      ) : null}
                    </View>

                    {item.notes ? (
                      <Text
                        variant="bodySmall"
                        numberOfLines={2}
                        style={{ color: theme.colors.onSurfaceVariant, marginTop: 6 }}
                      >
                        “{item.notes}”
                      </Text>
                    ) : (
                      <Text
                        variant="bodySmall"
                        style={{ color: theme.colors.onSurfaceVariant, marginTop: 6 }}
                      >
                        Tap card to rate & add personal notes
                      </Text>
                    )}
                  </View>
                </View>
              </Card>
            </View>
          )}
        />
      )}

      <Portal>
        <Dialog visible={Boolean(confirmDelete)} onDismiss={() => setConfirmDelete(null)}>
          <Dialog.Title>Remove from Watchlist?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Remove &ldquo;{confirmDelete?.title}&rdquo; and its saved notes from your watchlist?
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmDelete(null)}>Cancel</Button>
            <Button textColor={theme.colors.error} onPress={handleConfirmDelete}>
              Remove
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(snackMsg)} onDismiss={() => setSnackMsg(null)} duration={2400}>
        {snackMsg}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  headerArea: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  maxWidthWrap: {
    width: '100%',
    maxWidth: 880,
    alignSelf: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontWeight: '800',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyTitle: {
    fontWeight: '700',
  },
  card: {
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
  },
  cardRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 14,
  },
  posterWrap: {
    width: 82,
    height: 118,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  cardBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    flex: 1,
    fontWeight: '700',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  ratingChip: {
    height: 28,
  },
});
