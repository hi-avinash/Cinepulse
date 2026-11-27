import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  Chip,
  Dialog,
  Divider,
  List,
  Portal,
  Snackbar,
  Surface,
  Switch,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { useWatchlist } from '../../context/WatchlistContext';

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { isDark, toggleTheme } = useAppTheme();
  const { user, isLiveFirebase, updateUserDetails, logout } = useAuth();
  const { stats } = useWatchlist();

  const [editOpen, setEditOpen] = useState(false);
  const [nameInput, setNameInput] = useState(user?.displayName ?? '');
  const [genreInput, setGenreInput] = useState(user?.favoriteGenre ?? 'Drama');
  const [bioInput, setBioInput] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [snackMsg, setSnackMsg] = useState<string | null>(null);

  const initials = (user?.displayName ?? 'CP')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const openEditDialog = () => {
    setNameInput(user?.displayName ?? '');
    setGenreInput(user?.favoriteGenre ?? 'Drama');
    setBioInput(user?.bio ?? '');
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!nameInput.trim()) return;
    setSaving(true);
    try {
      await updateUserDetails({
        displayName: nameInput.trim(),
        favoriteGenre: genreInput.trim() || 'Drama',
        bio: bioInput.trim(),
      });
      setEditOpen(false);
      setSnackMsg('Profile updated!');
    } catch (err) {
      setSnackMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.maxWidthWrap}>
          <Card mode="elevated" style={[styles.profileCard, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.profileHeader}>
              <Avatar.Text
                size={72}
                label={initials}
                style={{ backgroundColor: theme.colors.primary }}
                color={theme.colors.onPrimary}
              />
              <View style={styles.profileInfo}>
                <Text variant="headlineSmall" style={styles.name}>
                  {user?.displayName ?? 'CinePulse Viewer'}
                </Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {user?.email}
                </Text>
                <View style={styles.chipRow}>
                  <Chip icon="heart-outline" compact>
                    {user?.favoriteGenre ?? 'Drama'}
                  </Chip>
                  <Chip
                    icon={isLiveFirebase ? 'cloud-check' : 'database-outline'}
                    compact
                    style={{
                      backgroundColor: isLiveFirebase
                        ? theme.colors.primaryContainer
                        : theme.colors.secondaryContainer,
                    }}
                  >
                    {isLiveFirebase ? 'Firebase Cloud' : 'Demo Storage'}
                  </Chip>
                </View>
              </View>
            </Card.Content>

            {user?.bio ? (
              <Card.Content style={{ paddingTop: 0 }}>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {user.bio}
                </Text>
              </Card.Content>
            ) : null}

            <Card.Actions>
              <Button icon="account-edit-outline" onPress={openEditDialog}>
                Edit Profile
              </Button>
            </Card.Actions>
          </Card>

          <Text variant="titleMedium" style={styles.sectionHeading}>
            Watchlist Insights
          </Text>

          <View style={styles.statsGrid}>
            <Surface style={[styles.statBox, { backgroundColor: theme.colors.surface }]} elevation={1}>
              <Text variant="headlineMedium" style={{ color: theme.colors.primary, fontWeight: '800' }}>
                {stats.total}
              </Text>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Saved Shows
              </Text>
            </Surface>

            <Surface style={[styles.statBox, { backgroundColor: theme.colors.surface }]} elevation={1}>
              <Text variant="headlineMedium" style={{ color: theme.colors.secondary, fontWeight: '800' }}>
                {stats.completed}
              </Text>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Completed
              </Text>
            </Surface>

            <Surface style={[styles.statBox, { backgroundColor: theme.colors.surface }]} elevation={1}>
              <Text variant="headlineMedium" style={{ color: theme.colors.tertiary, fontWeight: '800' }}>
                {stats.averageUserRating > 0 ? `${stats.averageUserRating}★` : '—'}
              </Text>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Avg Rating
              </Text>
            </Surface>

            <Surface style={[styles.statBox, { backgroundColor: theme.colors.surface }]} elevation={1}>
              <Text variant="headlineMedium" style={{ color: theme.colors.onSurface, fontWeight: '800' }}>
                {stats.reviewsCount}
              </Text>
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Reviews
              </Text>
            </Surface>
          </View>

          <Card mode="elevated" style={[styles.settingsCard, { backgroundColor: theme.colors.surface }]}>
            <List.Item
              title="Dark Theme"
              description="Switch between Midnight Cinema and Light mode"
              left={(props) => <List.Icon {...props} icon="theme-light-dark" />}
              right={() => <Switch value={isDark} onValueChange={toggleTheme} />}
            />
            <Divider />
            <List.Item
              title="Preview App Splash Screen"
              description="Replay the animated CinePulse icon splash screen"
              left={(props) => <List.Icon {...props} icon="cellphone-screenshot" />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => router.push('/splash')}
            />
            <Divider />
            <List.Item
              title="Data & API Source"
              description="TVMaze REST API + Firebase Auth & Firestore"
              left={(props) => <List.Icon {...props} icon="api" />}
            />
          </Card>

          <Button
            mode="contained-tonal"
            icon="logout"
            buttonColor={theme.colors.errorContainer}
            textColor={theme.colors.error}
            onPress={logout}
            style={styles.logoutBtn}
            contentStyle={{ paddingVertical: 6 }}
          >
            Sign Out
          </Button>
        </View>
      </ScrollView>

      <Portal>
        <Dialog visible={editOpen} onDismiss={() => setEditOpen(false)}>
          <Dialog.Title>Edit Profile</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Display Name"
              value={nameInput}
              onChangeText={setNameInput}
              mode="outlined"
            />
            <TextInput
              label="Favorite Genre"
              value={genreInput}
              onChangeText={setGenreInput}
              mode="outlined"
            />
            <TextInput
              label="Bio"
              value={bioInput}
              onChangeText={setBioInput}
              mode="outlined"
              multiline
              numberOfLines={3}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditOpen(false)}>Cancel</Button>
            <Button onPress={handleSaveProfile} loading={saving} disabled={saving}>
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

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
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  maxWidthWrap: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  profileCard: {
    borderRadius: 20,
    marginBottom: 20,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingBottom: 12,
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontWeight: '800',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  sectionHeading: {
    fontWeight: '700',
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    minWidth: 140,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    gap: 4,
  },
  settingsCard: {
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 20,
  },
  logoutBtn: {
    borderRadius: 14,
  },
  dialogContent: {
    gap: 12,
  },
});
