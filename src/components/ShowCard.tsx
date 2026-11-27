import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Card, Chip, IconButton, Text, useTheme } from 'react-native-paper';
import { getShowPoster, stripHtml } from '../services/tvmazeApi';
import type { TvShow } from '../types/show';

interface ShowCardProps {
  show: TvShow;
  inWatchlist: boolean;
  onPress: () => void;
  onToggleWatchlist: () => void;
}

export function ShowCard({ show, inWatchlist, onPress, onToggleWatchlist }: ShowCardProps) {
  const theme = useTheme();
  const poster = getShowPoster(show.image, 'medium');
  const year = show.premiered ? show.premiered.slice(0, 4) : 'TBA';
  const rating = show.rating?.average ? show.rating.average.toFixed(1) : 'N/A';

  return (
    <Card
      mode="elevated"
      onPress={onPress}
      style={[styles.card, { backgroundColor: theme.colors.surface }]}
    >
      <View style={styles.row}>
        <View style={[styles.posterWrap, { backgroundColor: theme.colors.surfaceVariant }]}>
          {poster ? (
            <Image source={{ uri: poster }} style={styles.poster} resizeMode="cover" />
          ) : (
            <MaterialCommunityIcons
              name="television-classic"
              size={36}
              color={theme.colors.onSurfaceVariant}
            />
          )}
        </View>

        <View style={styles.content}>
          <View style={styles.headerRow}>
            <Text variant="titleMedium" numberOfLines={1} style={styles.title}>
              {show.name}
            </Text>
            <IconButton
              icon={inWatchlist ? 'bookmark-check' : 'bookmark-plus-outline'}
              iconColor={inWatchlist ? theme.colors.secondary : theme.colors.primary}
              size={22}
              onPress={onToggleWatchlist}
              accessibilityLabel={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
              style={styles.bookmarkBtn}
            />
          </View>

          <View style={styles.metaRow}>
            <View style={styles.ratingBadge}>
              <MaterialCommunityIcons name="star" size={14} color="#F59E0B" />
              <Text variant="labelMedium" style={styles.ratingText}>
                {rating}
              </Text>
            </View>
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              • {year} • {show.status}
            </Text>
          </View>

          <View style={styles.genreRow}>
            {show.genres.slice(0, 2).map((genre) => (
              <Chip
                key={genre}
                compact
                style={[styles.chip, { backgroundColor: theme.colors.surfaceVariant }]}
                textStyle={styles.chipText}
              >
                {genre}
              </Chip>
            ))}
          </View>

          <Text
            variant="bodySmall"
            numberOfLines={2}
            style={[styles.summary, { color: theme.colors.onSurfaceVariant }]}
          >
            {stripHtml(show.summary)}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    padding: 12,
    gap: 14,
  },
  posterWrap: {
    width: 92,
    height: 132,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    fontWeight: '700',
  },
  bookmarkBtn: {
    margin: -6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontWeight: '700',
    color: '#F59E0B',
  },
  genreRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 6,
  },
  chip: {
    height: 26,
  },
  chipText: {
    fontSize: 11,
    lineHeight: 14,
  },
  summary: {
    lineHeight: 17,
  },
});
