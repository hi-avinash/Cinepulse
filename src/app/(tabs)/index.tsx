import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Snackbar,
  Surface,
  Text,
  useTheme,
} from 'react-native-paper';
import { ShowCard } from '../../components/ShowCard';
import { useAuth } from '../../context/AuthContext';
import { useWatchlist } from '../../context/WatchlistContext';
import { fetchShowsCatalog, getShowPoster, stripHtml } from '../../services/tvmazeApi';
import type { TvShow } from '../../types/show';

const GENRES = ['All', 'Drama', 'Science-Fiction', 'Crime', 'Comedy', 'Thriller', 'Action'];

export default function DiscoverScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { getItem, saveShow, removeShow } = useWatchlist();

  const [shows, setShows] = useState<TvShow[]>([]);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackMsg, setSnackMsg] = useState<string | null>(null);

  const loadCatalog = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await fetchShowsCatalog(0);
      setShows(data.slice(0, 60));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shows from TVMaze.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchShowsCatalog(0)
      .then((data) => {
        if (active) {
          setShows(data.slice(0, 60));
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load shows from TVMaze.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredShows = useMemo(() => {
    if (selectedGenre === 'All') return shows;
    return shows.filter((show) => show.genres.includes(selectedGenre));
  }, [shows, selectedGenre]);

  const featuredShow = filteredShows[0] ?? shows[0] ?? null;
  const listShows = featuredShow
    ? filteredShows.filter((item) => item.id !== featuredShow.id)
    : filteredShows;

  const handleToggleWatchlist = async (show: TvShow) => {
    const existing = getItem(show.id);
    try {
      if (existing) {
        await removeShow(show.id);
        setSnackMsg(`Removed "${show.name}" from your watchlist.`);
      } else {
        await saveShow(show, { status: 'want_to_watch' });
        setSnackMsg(`Saved "${show.name}" to your watchlist!`);
      }
    } catch (err) {
      setSnackMsg(err instanceof Error ? err.message : 'Could not update watchlist.');
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" />
        <Text variant="bodyMedium" style={{ marginTop: 12, color: theme.colors.onSurfaceVariant }}>
          Fetching trending shows from TVMaze API...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background, padding: 24 }]}>
        <MaterialCommunityIcons name="cloud-off-outline" size={48} color={theme.colors.error} />
        <Text variant="titleMedium" style={{ marginTop: 12, textAlign: 'center' }}>
          {error}
        </Text>
        <Button mode="contained" onPress={() => loadCatalog(false)} style={{ marginTop: 16 }}>
          Retry API Call
        </Button>
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={listShows}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadCatalog(true)} />
        }
        ListHeaderComponent={
          <View style={styles.maxWidthWrap}>
            <View style={styles.greetingRow}>
              <View style={styles.flex}>
                <Text variant="titleLarge" style={styles.greetingTitle}>
                  Hi, {user?.displayName.split(' ')[0] ?? 'Viewer'}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  Live TV catalog powered by TVMaze External API
                </Text>
              </View>
              <Button
                mode="outlined"
                icon="refresh"
                compact
                onPress={() => loadCatalog(true)}
                loading={refreshing}
              >
                Refresh
              </Button>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.genreBar}
            >
              {GENRES.map((genre) => (
                <Chip
                  key={genre}
                  selected={selectedGenre === genre}
                  onPress={() => setSelectedGenre(genre)}
                  showSelectedCheck
                  style={styles.genreChip}
                >
                  {genre}
                </Chip>
              ))}
            </ScrollView>

            {featuredShow ? (
              <Card
                mode="elevated"
                onPress={() => router.push(`/show/${featuredShow.id}`)}
                style={[styles.heroCard, { backgroundColor: theme.colors.surface }]}
              >
                <View style={styles.heroRow}>
                  <Image
                    source={{ uri: getShowPoster(featuredShow.image, 'original') ?? '' }}
                    style={styles.heroPoster}
                    resizeMode="cover"
                  />
                  <View style={styles.heroBody}>
                    <Surface
                      style={[styles.badgePill, { backgroundColor: theme.colors.primaryContainer }]}
                      elevation={0}
                    >
                      <Text variant="labelSmall" style={{ color: theme.colors.onPrimaryContainer, fontWeight: '700' }}>
                        TOP RATED PICK
                      </Text>
                    </Surface>
                    <Text variant="titleLarge" numberOfLines={2} style={styles.heroTitle}>
                      {featuredShow.name}
                    </Text>
                    <Text variant="labelMedium" style={{ color: '#F59E0B', fontWeight: '700' }}>
                      ★ {featuredShow.rating?.average?.toFixed(1) ?? 'N/A'} •{' '}
                      {featuredShow.genres.slice(0, 2).join(' / ')}
                    </Text>
                    <Text
                      variant="bodySmall"
                      numberOfLines={3}
                      style={{ color: theme.colors.onSurfaceVariant, marginTop: 6 }}
                    >
                      {stripHtml(featuredShow.summary)}
                    </Text>
                    <View style={styles.heroActions}>
                      <Button
                        mode="contained"
                        compact
                        onPress={() => router.push(`/show/${featuredShow.id}`)}
                      >
                        Details
                      </Button>
                      <Button
                        mode="outlined"
                        compact
                        icon={getItem(featuredShow.id) ? 'bookmark-check' : 'bookmark-plus-outline'}
                        onPress={() => handleToggleWatchlist(featuredShow)}
                      >
                        {getItem(featuredShow.id) ? 'Saved' : 'Watchlist'}
                      </Button>
                    </View>
                  </View>
                </View>
              </Card>
            ) : null}

            <Text variant="titleMedium" style={styles.sectionTitle}>
              {selectedGenre === 'All' ? 'Trending Series' : `${selectedGenre} Series`} (
              {filteredShows.length})
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.maxWidthWrap}>
            <ShowCard
              show={item}
              inWatchlist={Boolean(getItem(item.id))}
              onPress={() => router.push(`/show/${item.id}`)}
              onToggleWatchlist={() => handleToggleWatchlist(item)}
            />
          </View>
        )}
      />

      <Snackbar
        visible={Boolean(snackMsg)}
        onDismiss={() => setSnackMsg(null)}
        duration={2400}
      >
        {snackMsg}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  maxWidthWrap: {
    width: '100%',
    maxWidth: 880,
    alignSelf: 'center',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  greetingTitle: {
    fontWeight: '800',
  },
  genreBar: {
    gap: 8,
    paddingBottom: 14,
  },
  genreChip: {
    borderRadius: 10,
  },
  heroCard: {
    borderRadius: 18,
    marginBottom: 20,
    overflow: 'hidden',
  },
  heroRow: {
    flexDirection: 'row',
    padding: 14,
    gap: 14,
  },
  heroPoster: {
    width: 112,
    height: 166,
    borderRadius: 12,
  },
  heroBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  badgePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 4,
  },
  heroTitle: {
    fontWeight: '800',
  },
  heroActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 12,
  },
});
