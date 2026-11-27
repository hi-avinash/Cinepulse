import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Avatar,
  Button,
  Card,
  Chip,
  Divider,
  IconButton,
  SegmentedButtons,
  Snackbar,
  Surface,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { useWatchlist } from '../../context/WatchlistContext';
import { fetchShowDetails, getShowPoster, stripHtml } from '../../services/tvmazeApi';
import type { TvShowDetails, WatchStatus } from '../../types/show';

export default function ShowDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { getItem, saveShow, removeShow } = useWatchlist();

  const numericId = Number(id);
  const validId = Number.isFinite(numericId);
  const savedItem = getItem(numericId);

  const [details, setDetails] = useState<TvShowDetails | null>(null);
  const [loading, setLoading] = useState(validId);
  const [error, setError] = useState<string | null>(validId ? null : 'Invalid show identifier.');

  const [draftStatus, setDraftStatus] = useState<WatchStatus | null>(null);
  const [draftRating, setDraftRating] = useState<number | null>(null);
  const [draftNotes, setDraftNotes] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [snackMsg, setSnackMsg] = useState<string | null>(null);

  const status: WatchStatus = draftStatus ?? savedItem?.status ?? 'want_to_watch';
  const userRating: number = draftRating ?? savedItem?.userRating ?? 0;
  const notes: string = draftNotes ?? savedItem?.notes ?? '';

  useEffect(() => {
    if (!validId) return;

    let active = true;
    fetchShowDetails(numericId)
      .then((data) => {
        if (active) {
          setDetails(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load show details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [numericId, validId]);

  const handleSave = async () => {
    if (!details) return;
    setSaving(true);
    try {
      await saveShow(details, { status, userRating, notes });
      setDraftStatus(null);
      setDraftRating(null);
      setDraftNotes(null);
      setSnackMsg(savedItem ? 'Watchlist entry updated in Firestore!' : 'Added to your Firestore watchlist!');
    } catch (err) {
      setSnackMsg(err instanceof Error ? err.message : 'Failed to save show.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!details) return;
    setSaving(true);
    try {
      await removeShow(details.id);
      setDraftStatus('want_to_watch');
      setDraftRating(0);
      setDraftNotes('');
      setSnackMsg('Removed from your watchlist.');
    } catch (err) {
      setSnackMsg(err instanceof Error ? err.message : 'Failed to remove show.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" />
        <Text variant="bodyMedium" style={{ marginTop: 12, color: theme.colors.onSurfaceVariant }}>
          Loading cast & episodes from TVMaze API...
        </Text>
      </View>
    );
  }

  if (error || !details) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background, padding: 24 }]}>
        <Text variant="titleMedium" style={{ color: theme.colors.error }}>
          {error ?? 'Show not found.'}
        </Text>
      </View>
    );
  }

  const poster = getShowPoster(details.image, 'original');
  const cast = details._embedded?.cast?.slice(0, 12) ?? [];
  const episodes = details._embedded?.episodes ?? [];
  const networkName = details.network?.name ?? details.webChannel?.name ?? 'Streaming / TV';

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <Stack.Screen options={{ title: details.name }} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.maxWidthWrap}>
          <Card mode="elevated" style={[styles.heroCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.heroRow}>
              <View style={[styles.posterWrap, { backgroundColor: theme.colors.surfaceVariant }]}>
                {poster ? (
                  <Image source={{ uri: poster }} style={styles.poster} resizeMode="cover" />
                ) : (
                  <MaterialCommunityIcons
                    name="television-classic"
                    size={48}
                    color={theme.colors.onSurfaceVariant}
                  />
                )}
              </View>

              <View style={styles.heroMeta}>
                <Text variant="headlineSmall" style={styles.showTitle}>
                  {details.name}
                </Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {networkName} • {details.premiered?.slice(0, 4) ?? 'TBA'} • {details.status}
                </Text>
                <View style={styles.metaChips}>
                  <Chip icon="star" compact>
                    {details.rating?.average ? `${details.rating.average.toFixed(1)} IMDb/TVMaze` : 'Unrated'}
                  </Chip>
                  <Chip icon="playlist-play" compact>
                    {episodes.length} Episodes
                  </Chip>
                  {details.runtime ? (
                    <Chip icon="clock-outline" compact>
                      {details.runtime}m
                    </Chip>
                  ) : null}
                </View>

                <View style={styles.genreWrap}>
                  {details.genres.map((genre) => (
                    <Chip
                      key={genre}
                      compact
                      style={{ backgroundColor: theme.colors.surfaceVariant }}
                    >
                      {genre}
                    </Chip>
                  ))}
                </View>
              </View>
            </View>

            <Divider />
            <Card.Content style={styles.synopsisBlock}>
              <Text variant="titleMedium" style={styles.sectionHeading}>
                Synopsis
              </Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, lineHeight: 22 }}>
                {stripHtml(details.summary)}
              </Text>
            </Card.Content>
          </Card>

          <Surface style={[styles.trackerCard, { backgroundColor: theme.colors.surface }]} elevation={2}>
            <Text variant="titleMedium" style={styles.sectionHeading}>
              Your Watchlist & Review
            </Text>

            <SegmentedButtons
              value={status}
              onValueChange={(value) => setDraftStatus(value as WatchStatus)}
              buttons={[
                { value: 'want_to_watch', label: 'Want to Watch' },
                { value: 'watching', label: 'Watching' },
                { value: 'completed', label: 'Completed' },
              ]}
              style={{ marginBottom: 14 }}
            />

            <Text variant="labelLarge" style={{ marginBottom: 4 }}>
              Your Rating ({userRating > 0 ? `${userRating}/5` : 'Tap stars'})
            </Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <IconButton
                  key={star}
                  icon={star <= userRating ? 'star' : 'star-outline'}
                  iconColor={star <= userRating ? '#F59E0B' : theme.colors.onSurfaceVariant}
                  size={28}
                  onPress={() => setDraftRating(star === userRating ? 0 : star)}
                />
              ))}
            </View>

            <TextInput
              label="Personal Review / Episode Notes"
              value={notes}
              onChangeText={setDraftNotes}
              mode="outlined"
              multiline
              numberOfLines={3}
              placeholder="Write your thoughts or bookmark which episode you're on..."
              style={{ marginBottom: 14 }}
            />

            <View style={styles.actionRow}>
              <Button
                mode="contained"
                icon="content-save-outline"
                onPress={handleSave}
                loading={saving}
                disabled={saving}
                style={styles.flex}
              >
                {savedItem ? 'Update Watchlist' : 'Save to Watchlist'}
              </Button>
              {savedItem ? (
                <Button
                  mode="outlined"
                  icon="delete-outline"
                  textColor={theme.colors.error}
                  onPress={handleRemove}
                  disabled={saving}
                >
                  Remove
                </Button>
              ) : null}
            </View>
          </Surface>

          {cast.length > 0 ? (
            <View style={styles.section}>
              <Text variant="titleMedium" style={styles.sectionHeading}>
                Featured Cast
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.castScroll}>
                {cast.map((member, index) => {
                  const avatarUrl = getShowPoster(member.person.image, 'medium');
                  return (
                    <Surface
                      key={`${member.person.id}-${index}`}
                      style={[styles.castCard, { backgroundColor: theme.colors.surface }]}
                      elevation={1}
                    >
                      {avatarUrl ? (
                        <Avatar.Image size={56} source={{ uri: avatarUrl }} />
                      ) : (
                        <Avatar.Text
                          size={56}
                          label={member.person.name.slice(0, 2).toUpperCase()}
                        />
                      )}
                      <Text variant="labelMedium" numberOfLines={1} style={styles.castName}>
                        {member.person.name}
                      </Text>
                      <Text
                        variant="labelSmall"
                        numberOfLines={1}
                        style={{ color: theme.colors.onSurfaceVariant }}
                      >
                        as {member.character.name}
                      </Text>
                    </Surface>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {episodes.length > 0 ? (
            <Surface style={[styles.episodesCard, { backgroundColor: theme.colors.surface }]} elevation={1}>
              <Text variant="titleMedium" style={styles.sectionHeading}>
                Recent Episodes
              </Text>
              {episodes.slice(-5).reverse().map((ep, idx) => (
                <View key={ep.id}>
                  {idx > 0 ? <Divider style={{ marginVertical: 8 }} /> : null}
                  <View style={styles.episodeRow}>
                    <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
                      S{String(ep.season).padStart(2, '0')}E{String(ep.number ?? 0).padStart(2, '0')}
                    </Text>
                    <View style={styles.flex}>
                      <Text variant="bodyMedium" style={{ fontWeight: '600' }}>
                        {ep.name}
                      </Text>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        Aired: {ep.airdate || 'TBA'}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </Surface>
          ) : null}
        </View>
      </ScrollView>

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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  maxWidthWrap: {
    width: '100%',
    maxWidth: 880,
    alignSelf: 'center',
  },
  heroCard: {
    borderRadius: 20,
    marginBottom: 18,
    overflow: 'hidden',
  },
  heroRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 16,
  },
  posterWrap: {
    width: 136,
    height: 200,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  heroMeta: {
    flex: 1,
    minWidth: 220,
    gap: 8,
  },
  showTitle: {
    fontWeight: '800',
  },
  metaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  synopsisBlock: {
    paddingTop: 14,
  },
  sectionHeading: {
    fontWeight: '700',
    marginBottom: 8,
  },
  trackerCard: {
    padding: 18,
    borderRadius: 18,
    marginBottom: 20,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  section: {
    marginBottom: 20,
  },
  castScroll: {
    gap: 10,
  },
  castCard: {
    width: 118,
    padding: 12,
    borderRadius: 14,
    alignItems: 'center',
    gap: 6,
  },
  castName: {
    fontWeight: '700',
    textAlign: 'center',
  },
  episodesCard: {
    padding: 16,
    borderRadius: 18,
  },
  episodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
