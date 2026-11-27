import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Chip, Searchbar, Snackbar, Text, useTheme } from 'react-native-paper';
import { ShowCard } from '../../components/ShowCard';
import { useWatchlist } from '../../context/WatchlistContext';
import { searchShows } from '../../services/tvmazeApi';
import type { TvShow } from '../../types/show';

const QUICK_TOPICS = ['Stranger', 'Sherlock', 'Star Trek', 'Batman', 'Office', 'Cyber'];

export default function SearchScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { getItem, saveShow, removeShow } = useWatchlist();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TvShow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackMsg, setSnackMsg] = useState<string | null>(null);

  const runSearch = async (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setQuery(clean);
    setLoading(true);
    setError(null);
    setSearchedOnce(true);
    try {
      const data = await searchShows(clean);
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWatchlist = async (show: TvShow) => {
    const existing = getItem(show.id);
    try {
      if (existing) {
        await removeShow(show.id);
        setSnackMsg(`Removed "${show.name}" from watchlist.`);
      } else {
        await saveShow(show, { status: 'want_to_watch' });
        setSnackMsg(`Added "${show.name}" to watchlist!`);
      }
    } catch (err) {
      setSnackMsg(err instanceof Error ? err.message : 'Failed to update watchlist.');
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <View style={styles.topSection}>
        <View style={styles.maxWidthWrap}>
          <Searchbar
            placeholder="Search TV shows via TVMaze API..."
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => runSearch(query)}
            onIconPress={() => runSearch(query)}
            style={[styles.searchbar, { backgroundColor: theme.colors.surface }]}
          />

          <View style={styles.topicsWrap}>
            {QUICK_TOPICS.map((topic) => (
              <Chip
                key={topic}
                icon="trending-up"
                compact
                onPress={() => runSearch(topic)}
                style={styles.topicChip}
              >
                {topic}
              </Chip>
            ))}
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
          <Text variant="bodyMedium" style={{ marginTop: 12, color: theme.colors.onSurfaceVariant }}>
            Searching TVMaze database...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text variant="bodyLarge" style={{ color: theme.colors.error }}>
            {error}
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name={searchedOnce ? 'movie-search-outline' : 'television-guide'}
                size={54}
                color={theme.colors.onSurfaceVariant}
              />
              <Text variant="titleMedium" style={styles.emptyTitle}>
                {searchedOnce ? `No results for "${query}"` : 'Search Any Series'}
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}
              >
                {searchedOnce
                  ? 'Try another title or tap one of the quick topic chips above.'
                  : 'Enter a show title above or pick a quick topic to fetch live data from the external TVMaze API.'}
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
      )}

      <Snackbar visible={Boolean(snackMsg)} onDismiss={() => setSnackMsg(null)} duration={2200}>
        {snackMsg}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topSection: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  maxWidthWrap: {
    width: '100%',
    maxWidth: 880,
    alignSelf: 'center',
  },
  searchbar: {
    borderRadius: 14,
  },
  topicsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    marginBottom: 4,
  },
  topicChip: {
    borderRadius: 10,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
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
});
