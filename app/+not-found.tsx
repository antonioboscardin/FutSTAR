import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useAppContext } from '../store/progress';
import BackButton from '../components/BackButton';
import { t } from '../i18n';

export default function NotFoundScreen() {
  const { theme } = useAppContext();
  const c = theme.colors;

  return (
    <>
      <Stack.Screen
        options={{
          title: t('not_found_oops'),
          headerBackTitle: '',
          headerBackVisible: false,
          headerLeft: () => <BackButton style={{ paddingLeft: 8 }} />,
        }}
      />
      <View style={[styles.container, { backgroundColor: c.bgPrimary }]}>
        <Text style={styles.emoji}>🤔</Text>
        <Text style={[styles.title, { color: c.textPrimary }]}>{t('not_found_title')}</Text>
        <Link href="/" style={styles.link}>
          <Text style={[styles.linkText, { color: c.accentGreen }]}>{t('not_found_back')}</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  emoji: { fontSize: 40, marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700' },
  link: { marginTop: 15, paddingVertical: 15 },
  linkText: { fontSize: 14 },
});
