// FutStar — Aba Ranking (Pessoal Evolutivo + Leaderboard)
// Liga atual, milestones, evolução pessoal, estatísticas reais
// Leaderboard com seed players + jogador real

import { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Dimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppContext } from '../../store/progress';
import { withOpacity } from '../../constants/theme';
import { t } from '../../i18n';
import ProgressBar from '../../components/ProgressBar';
import { ACHIEVEMENTS } from '../../data/achievements';
import {
  getLeague, getNextLeague, getLeagueProgress,
  calculateCompositeScore, getMilestoneStatus,
  calculatePersonalStats, LEAGUES,
  getDynamicSeedPlayers, type SeedPlayer,
} from '../../data/ranking';
import { POSITIONS, type PositionKey } from '../../data/positions';
import { auth } from '../../services/firebase';
import ChildSafeBanner from '../../components/ChildSafeBanner';
import { usePremium } from '../../hooks/usePremium';
import {
  uploadMyScore,
  fetchLeaderboard,
  resolvePlayerDisplayName,
  subscribeLeaderboardCacheClear,
  type OnlinePlayer,
} from '../../services/onlineRanking';
import {
  getOrCreateRankingNickname,
  regenerateRankingNickname,
} from '../../services/rankingNickname';

let _leaderboardCache: OnlinePlayer[] = [];
let _lastFetchTime = 0;
const LEADERBOARD_CACHE_MS = 5 * 60 * 1000; // 5 minutos
const LEADERBOARD_STORAGE_KEY = 'futstar_leaderboard_v1';

const POSITION_LABEL_KEYS: Record<string, string> = {
  ...Object.fromEntries(
    Object.values(POSITIONS).map((p) => [p.label.toLowerCase(), `position_${p.key}`]),
  ),
  atacante: 'position_atacante',
  meia: 'position_meia',
  lateral: 'position_lateral',
  zagueiro: 'position_zagueiro',
};

function translatePositionLabel(label: string): string {
  const key = POSITION_LABEL_KEYS[label.trim().toLowerCase()];
  return key ? t(key) : label;
}

export default function RankingScreen() {
  const {
    theme, profile, xp, streak, playerLevel,
    unlockedAchievements, completedTrainings,
  } = useAppContext();
  const c = theme.colors;
  const { isPremium } = usePremium();

  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[]>(_leaderboardCache);
  const [loadingRanking, setLoadingRanking] = useState(false);
  const [myUid, setMyUid] = useState<string | null>(auth?.currentUser?.uid ?? null);
  const [rankingNickname, setRankingNickname] = useState<string | null>(null);
  const [changingNickname, setChangingNickname] = useState(false);
  const cachedOnlinePlayers = useRef<typeof onlinePlayers>([]);

  const league = getLeague(xp);
  const nextLeague = getNextLeague(xp);
  const leaguePct = getLeagueProgress(xp);
  const myScore = calculateCompositeScore(xp, streak, unlockedAchievements.length);

  const milestoneStatus = useMemo(
    () => getMilestoneStatus(xp),
    [xp]
  );

  const stats = useMemo(
    () => calculatePersonalStats(completedTrainings, streak, profile?.createdAt),
    [completedTrainings, streak, profile?.createdAt]
  );

  // Carrega ou cria o apelido automático neutro do ranking (nunca usa o nome real)
  useEffect(() => {
    let active = true;
    getOrCreateRankingNickname()
      .then((nick) => {
        if (active) setRankingNickname(nick);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Limpa cache em memória/disco quando a conta for apagada
  useEffect(() => {
    return subscribeLeaderboardCacheClear(() => {
      _leaderboardCache = [];
      _lastFetchTime = 0;
      cachedOnlinePlayers.current = [];
      setOnlinePlayers([]);
      setMyUid(null);
      setRankingNickname(null);
      AsyncStorage.removeItem(LEADERBOARD_STORAGE_KEY).catch(() => {});
    });
  }, []);

  // ---- Efeito 1: upload score quando xp/streak/posição/apelido muda (apenas jogadores) ----
  useEffect(() => {
    if (!profile || profile.userType === 'parent' || !rankingNickname) return;
    const posLabel = profile.position
      ? (POSITIONS[profile.position as PositionKey]?.label || profile.position)
      : '';
    uploadMyScore({
      position: posLabel,
      xp,
      streak,
    })
      .then((res) => {
        if (res) {
          const { uid, nickname } = res;
          setMyUid(uid);
          setRankingNickname(nickname);
          setOnlinePlayers(prev => {
            if (prev.length === 0) return prev;
            const idx = prev.findIndex(p => p.id === uid);
            const updated: OnlinePlayer = {
              id: uid,
              nickname,
              name: nickname,
              position: posLabel,
              xp,
              streak,
            };
            const next = idx >= 0
              ? prev.map(p => (p.id === uid ? updated : p))
              : [...prev, updated];
            _leaderboardCache = next;
            cachedOnlinePlayers.current = next;
            AsyncStorage.setItem(
              LEADERBOARD_STORAGE_KEY,
              JSON.stringify({ players: next, timestamp: Date.now() }),
            ).catch(() => {});
            return next;
          });
        }
      })
      .catch(err => console.warn('[FutStar] uploadMyScore error:', err));
  }, [xp, streak, profile?.position, profile?.userType, rankingNickname]);

  const handleChangeNickname = async () => {
    if (changingNickname) return;
    setChangingNickname(true);
    try {
      const nextNick = await regenerateRankingNickname();
      setRankingNickname(nextNick);
      const currentUid = myUid ?? auth?.currentUser?.uid ?? null;
      const posLabel = profile?.position
        ? (POSITIONS[profile.position as PositionKey]?.label || profile.position)
        : '';
      if (currentUid) {
        setOnlinePlayers(prev => {
          const idx = prev.findIndex(p => p.id === currentUid);
          if (idx < 0) return prev;
          const next = prev.map(p =>
            p.id === currentUid
              ? { ...p, nickname: nextNick, name: nextNick, position: posLabel, xp, streak }
              : p,
          );
          _leaderboardCache = next;
          cachedOnlinePlayers.current = next;
          AsyncStorage.setItem(
            LEADERBOARD_STORAGE_KEY,
            JSON.stringify({ players: next, timestamp: Date.now() }),
          ).catch(() => {});
          return next;
        });
      }
      if (profile && profile.userType !== 'parent') {
        uploadMyScore({ position: posLabel, xp, streak }).catch(() => {});
      }
    } finally {
      setChangingNickname(false);
    }
  };

  // ---- Efeito 2: fetch leaderboard ao montar ----
  useEffect(() => {
    let active = true;
    const run = async () => {
      const now = Date.now();
      // Recuperar do AsyncStorage se módulo foi re-executado (dev/Expo Go)
      if (_leaderboardCache.length === 0) {
        try {
          const stored = await AsyncStorage.getItem(LEADERBOARD_STORAGE_KEY);
          if (stored) {
            const { players, timestamp } = JSON.parse(stored);
            if (players.length > 0 && now - timestamp < LEADERBOARD_CACHE_MS) {
              _leaderboardCache = players;
              _lastFetchTime = timestamp;
            }
          }
        } catch {}
      }
      // Se tem cache válido (menos de 5 min), usa direto sem re-fetch
      if (_leaderboardCache.length > 0 && now - _lastFetchTime < LEADERBOARD_CACHE_MS) {
        setOnlinePlayers(_leaderboardCache);
        cachedOnlinePlayers.current = _leaderboardCache;
        setLoadingRanking(false);
        return;
      }
      setLoadingRanking(true);
      try {
        const players = await fetchLeaderboard();
        console.log('[FutStar] fetchLeaderboard returned', players.length, 'players');
        if (active) {
          if (players.length > 0) {
            _leaderboardCache = players;
            _lastFetchTime = now;
            // Persistir no disco para sobreviver a hot-reload/remount
            AsyncStorage.setItem(
              LEADERBOARD_STORAGE_KEY,
              JSON.stringify({ players, timestamp: now })
            ).catch(() => {});
            cachedOnlinePlayers.current = players;
          }
          setOnlinePlayers(players);
        }
      } catch (err) {
        console.warn('[FutStar] fetchLeaderboard error:', err);
        // Se falhar mas tem cache, usa o cache
        if (active && _leaderboardCache.length > 0) {
          setOnlinePlayers(_leaderboardCache);
          cachedOnlinePlayers.current = _leaderboardCache;
        }
      } finally {
        if (active) setLoadingRanking(false);
      }
    };
    run();
    return () => { active = false; };
  }, []); // só roda uma vez ao montar

  // ---- Leaderboard: merge user + seed players ----
  const leaderboard = useMemo<LeaderboardEntry[]>(() => {
    const posLabel = profile?.position
      ? (POSITIONS[profile.position as PositionKey]?.label || profile.position)
      : '';

    // Prefer real online players; use cache during re-fetch; fall back to seeds
    const effectivePlayers =
      onlinePlayers.length > 0
        ? onlinePlayers
        : (loadingRanking && cachedOnlinePlayers.current.length > 0)
          ? cachedOnlinePlayers.current
          : [];

    const currentUid = myUid ?? auth?.currentUser?.uid ?? null;
    const mySafeNickname = rankingNickname ?? resolvePlayerDisplayName(null, currentUid);

    const base: LeaderboardEntry[] = effectivePlayers.length > 0
      ? effectivePlayers.map(p => {
          const isMe = currentUid !== null && p.id === currentUid;
          return {
            id: p.id,
            nickname: isMe
              ? mySafeNickname
              : resolvePlayerDisplayName(p.nickname ?? p.name, p.id),
            position: p.position,
            xp: p.xp,
            streak: p.streak,
            isSeed: false,
            isMe,
            league: getLeague(p.xp),
          };
        })
      : getDynamicSeedPlayers().map(s => ({
          ...s,
          isMe: false,
          league: getLeague(s.xp),
        }));

    // Add "me" if my doc isn't in Firestore yet (first run / offline)
    const myAlreadyIn = base.some(e => e.isMe);
    if (!myAlreadyIn) {
      base.push({
        id: currentUid ?? 'me',
        nickname: mySafeNickname,
        position: posLabel,
        xp,
        streak,
        isSeed: false,
        isMe: true,
        league: getLeague(xp),
      });
    }

    return base.sort((a, b) => b.xp - a.xp);
  }, [xp, streak, profile?.position, onlinePlayers, myUid, loadingRanking, rankingNickname]);

  // ---- Modal state ----
  const [selectedPlayer, setSelectedPlayer] = useState<LeaderboardEntry | null>(null);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bgPrimary }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View>
            <LinearGradient
              colors={[c.accentYellow, withOpacity(c.accentYellow, 0)]}
              start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
              style={{ height: 3, borderRadius: 2, marginBottom: 12 }}
            />
            <View style={styles.header}>
              <Text style={styles.headerEmoji}>🏆</Text>
              <Text style={[styles.headerTitle, { color: c.textPrimary }]}>{t('ranking_title')}</Text>
              <Text style={[styles.headerSub, { color: c.textSecondary }]}>{t('ranking_sub_personal')}</Text>
            </View>
          </View>

          {/* League badge */}
          <LinearGradient
            colors={[withOpacity(league.color, 0.15), c.bgCard]}
            style={[styles.leagueCard, { borderColor: withOpacity(league.color, 0.3) }]}
          >
            <View style={styles.leagueTop}>
              <Text style={styles.leagueIcon}>{league.icon}</Text>
              <View style={styles.leagueInfo}>
                <Text style={[styles.leagueName, { color: league.color }]}>
                  {t('ranking_league')} {league.name}
                </Text>
                <Text style={[styles.leagueScore, { color: c.textSecondary }]}>
                  {t('ranking_score')}: {myScore}
                </Text>
              </View>
              <View style={styles.leagueXPBadge}>
                <Text style={[styles.leagueXPText, { color: c.accentYellow }]}>⚡ {xp} XP</Text>
              </View>
            </View>

            {nextLeague && (
              <View style={styles.nextLeagueSection}>
                <View style={styles.nextLeagueRow}>
                  <Text style={[styles.nextLeagueLabel, { color: c.textSecondary }]}>
                    {t('ranking_next_league')}: {nextLeague.icon} {nextLeague.name}
                  </Text>
                  <Text style={[styles.nextLeagueXP, { color: nextLeague.color }]}>
                    {nextLeague.minXP - xp} XP
                  </Text>
                </View>
                <ProgressBar progress={leaguePct} color={league.color} height={5} />
              </View>
            )}
          </LinearGradient>

          {/* ---- Apelido automático do ranking ---- */}
          {rankingNickname && (
            <View
              style={[
                styles.nicknameBar,
                { backgroundColor: c.bgCard, borderColor: c.borderDefault },
              ]}
            >
              <Text
                style={[styles.nicknameText, { color: c.textSecondary }]}
                numberOfLines={1}
              >
                {t('ranking_your_nickname', { nickname: rankingNickname })}
              </Text>
              <TouchableOpacity
                onPress={handleChangeNickname}
                disabled={changingNickname}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={t('ranking_change_nickname')}
                style={[
                  styles.nicknameBtn,
                  {
                    backgroundColor: withOpacity(c.accentGreen, 0.12),
                    borderColor: withOpacity(c.accentGreen, 0.35),
                    opacity: changingNickname ? 0.6 : 1,
                  },
                ]}
              >
                <Text style={[styles.nicknameBtnText, { color: c.accentGreen }]}>
                  {t('ranking_change_nickname')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ---- Leaderboard ---- */}
          <Text style={[styles.sectionLabel, { color: c.textMuted }]}>
            {t('ranking_general_label')}{loadingRanking ? ' ⏳' : ''}
          </Text>
          <View style={styles.leaderboard}>
            {leaderboard.map((entry, idx) => {
              const rank = idx + 1;
              const isTop3 = rank <= 3;
              const medalEmojis = ['🥇', '🥈', '🥉'];
              return (
                <TouchableOpacity
                  key={entry.id}
                  activeOpacity={0.7}
                  onPress={() => setSelectedPlayer(entry)}
                  style={[
                    styles.lbItem,
                    {
                      backgroundColor: entry.isMe
                        ? withOpacity(league.color, 0.10)
                        : c.bgCard,
                      borderColor: entry.isMe
                        ? withOpacity(league.color, 0.35)
                        : c.borderDefault,
                    },
                    entry.isMe && Platform.OS === 'ios' && {
                      shadowColor: c.accentGreen,
                      shadowOpacity: 0.25,
                      shadowRadius: 12,
                      shadowOffset: { width: 0, height: 4 },
                    },
                  ]}
                >
                  {entry.isMe && (
                    <LinearGradient
                      colors={[c.accentGreen, c.accentCyan]}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={{ height: 2, borderRadius: 1, marginBottom: 8, position: 'absolute', top: 0, left: 0, right: 0 }}
                    />
                  )}
                  <Text style={[styles.lbRank, {
                    color: isTop3 ? entry.league.color : c.textMuted,
                  }]}>
                    {isTop3 ? medalEmojis[rank - 1] : `#${rank}`}
                  </Text>
                  <View style={styles.lbInfo}>
                    <Text
                      style={[styles.lbName, {
                        color: entry.isMe ? league.color : c.textPrimary,
                      }]}
                      numberOfLines={1}
                    >
                      {entry.nickname}{entry.isMe ? ` ${t('ranking_you')}` : ''}
                    </Text>
                    <Text style={[styles.lbPosition, { color: c.textSecondary }]}>
                      {translatePositionLabel(entry.position)}
                    </Text>
                  </View>
                  <View style={styles.lbRight}>
                    <Text style={[styles.lbXP, { color: c.accentYellow }]}>⚡ {entry.xp}</Text>
                    {entry.streak > 0 && (
                      <Text style={[styles.lbStreak, { color: c.accentOrange }]}>🔥 {entry.streak}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Personal stats */}
          <Text style={[styles.sectionLabel, { color: c.textMuted }]}>{t('ranking_personal_stats')}</Text>
          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <LinearGradient
                colors={[c.accentGreen, withOpacity(c.accentGreen, 0)]}
                start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3 }}
              />
              <Text style={styles.statEmoji}>✅</Text>
              <Text style={[styles.statNum, { color: c.accentGreen }]}>{stats.totalTrainings}</Text>
              <Text style={[styles.statLabel, { color: c.textSecondary }]}>{t('ranking_stat_trainings')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <LinearGradient
                colors={[c.accentOrange, withOpacity(c.accentOrange, 0)]}
                start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3 }}
              />
              <Text style={styles.statEmoji}>🔥</Text>
              <Text style={[styles.statNum, { color: c.accentOrange }]}>{stats.bestStreak}</Text>
              <Text style={[styles.statLabel, { color: c.textSecondary }]}>{t('ranking_stat_best_streak')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <LinearGradient
                colors={[c.accentBlue, withOpacity(c.accentBlue, 0)]}
                start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3 }}
              />
              <Text style={styles.statEmoji}>📅</Text>
              <Text style={[styles.statNum, { color: c.accentBlue }]}>{stats.daysSinceStart}</Text>
              <Text style={[styles.statLabel, { color: c.textSecondary }]}>{t('ranking_stat_days')}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
              <LinearGradient
                colors={[c.accentPurple, withOpacity(c.accentPurple, 0)]}
                start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3 }}
              />
              <Text style={styles.statEmoji}>📊</Text>
              <Text style={[styles.statNum, { color: c.accentPurple }]}>{stats.trainingsPerWeek}</Text>
              <Text style={[styles.statLabel, { color: c.textSecondary }]}>{t('ranking_stat_per_week')}</Text>
            </View>
          </View>

          {/* Leagues overview */}
          <Text style={[styles.sectionLabel, { color: c.textMuted }]}>{t('ranking_leagues_overview')}</Text>
          {LEAGUES.map((l) => {
            const isCurrentLeague = l.key === league.key;
            const isReached = xp >= l.minXP;
            return (
              <View
                key={l.key}
                style={[
                  styles.leagueItem,
                  {
                    backgroundColor: isCurrentLeague
                      ? withOpacity(l.color, 0.08)
                      : c.bgCard,
                    borderColor: isCurrentLeague
                      ? withOpacity(l.color, 0.3)
                      : c.borderDefault,
                    borderLeftColor: l.color,
                    opacity: isReached ? 1 : 0.45,
                  },
                ]}
              >
                <Text style={styles.leagueItemIcon}>{l.icon}</Text>
                <View style={styles.leagueItemInfo}>
                  <Text style={[styles.leagueItemName, { color: isReached ? l.color : c.textMuted }]}>
                    {l.name}
                  </Text>
                  <Text style={[styles.leagueItemXP, { color: c.textSecondary }]}>
                    {l.maxXP === Infinity
                      ? `${l.minXP}+ XP`
                      : `${l.minXP} — ${l.maxXP} XP`}
                  </Text>
                </View>
                {isCurrentLeague && (
                  <View style={[styles.currentBadge, { backgroundColor: withOpacity(l.color, 0.15) }]}>
                    <Text style={[styles.currentBadgeText, { color: l.color }]}>
                      {t('ranking_current')}
                    </Text>
                  </View>
                )}
                {isReached && !isCurrentLeague && (
                  <Text style={[styles.leagueCheckmark, { color: c.accentGreen }]}>✓</Text>
                )}
              </View>
            );
          })}

          {/* Milestones timeline */}
          <Text style={[styles.sectionLabel, { color: c.textMuted }]}>{t('ranking_milestones')}</Text>

          {/* Next milestone card */}
          {milestoneStatus.next && (
            <View style={[styles.nextMilestoneCard, {
              backgroundColor: withOpacity(milestoneStatus.next.color, 0.06),
              borderColor: withOpacity(milestoneStatus.next.color, 0.2),
            }]}>
              <View style={styles.nextMilestoneRow}>
                <Text style={styles.nextMilestoneIcon}>{milestoneStatus.next.icon}</Text>
                <View style={styles.nextMilestoneInfo}>
                  <Text style={[styles.nextMilestoneLabel, { color: milestoneStatus.next.color }]}>
                    {t(milestoneStatus.next.labelKey)}
                  </Text>
                  <Text style={[styles.nextMilestoneXP, { color: c.textSecondary }]}>
                    {milestoneStatus.next.xp - xp} XP {t('ranking_to_unlock')}
                  </Text>
                </View>
              </View>
              <ProgressBar
                progress={milestoneStatus.nextProgress}
                color={milestoneStatus.next.color}
                height={5}
              />
            </View>
          )}

          {/* Milestone list */}
          <View style={styles.milestoneList}>
            {[...milestoneStatus.reached].reverse().map((m, i) => (
              <View
                key={m.xp}
                style={[styles.milestoneItem, {
                  backgroundColor: c.bgCard,
                  borderColor: withOpacity(m.color, 0.2),
                  borderLeftColor: m.color,
                }]}
              >
                <Text style={styles.milestoneIcon}>{m.icon}</Text>
                <View style={styles.milestoneInfo}>
                  <Text style={[styles.milestoneName, { color: m.color }]}>
                    {t(m.labelKey)}
                  </Text>
                  <Text style={[styles.milestoneXP, { color: c.textSecondary }]}>
                    {m.xp} XP
                  </Text>
                </View>
                <Text style={[styles.milestoneCheck, { color: c.accentGreen }]}>✓</Text>
              </View>
            ))}

            {milestoneStatus.reached.length === 0 && (
              <View style={[styles.emptyMilestone, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
                <Text style={styles.emptyMilestoneEmoji}>🌱</Text>
                <Text style={[styles.emptyMilestoneText, { color: c.textSecondary }]}>
                  {t('ranking_empty_milestones')}
                </Text>
              </View>
            )}
          </View>

          {/* Scoring explanation */}
          <View style={[styles.scoringCard, { backgroundColor: c.bgCard, borderColor: c.borderDefault }]}>
            <Text style={[styles.scoringTitle, { color: c.textMuted }]}>{t('ranking_scoring_title')}</Text>
            <Text style={[styles.scoringText, { color: c.textSecondary }]}>{t('ranking_scoring_desc')}</Text>
          </View>

          <View style={{ height: 20 }} />
        </View>
      </ScrollView>

      {/* ---- Player Profile Modal ---- */}
      <PlayerProfileModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        colors={c}
        realAchievements={unlockedAchievements}
      />

      {!isPremium && (
        <View style={styles.bannerContainer}>
          <ChildSafeBanner />
        </View>
      )}
    </SafeAreaView>
  );
}

// ==============================================================
// Types
// ==============================================================

type LeaderboardEntry = {
  id: string;
  nickname: string;
  position: string;
  xp: number;
  streak: number;
  isSeed: boolean;
  isMe: boolean;
  league: ReturnType<typeof getLeague>;
};

// ==============================================================
// Seed achievement generator
// ==============================================================

const GENERIC_ACHIEVEMENTS = [
  { icon: '🔥', nameKey: 'ranking_badge_first_step' },
  { icon: '📅', nameKey: 'ranking_badge_consistent' },
  { icon: '⭐', nameKey: 'ranking_badge_perfect_week' },
  { icon: '🦶', nameKey: 'ranking_badge_ambidextrous' },
  { icon: '💪', nameKey: 'ranking_badge_machine' },
  { icon: '🏆', nameKey: 'ranking_badge_phase_conquered' },
  { icon: '🎖️', nameKey: 'ranking_badge_disciplined' },
  { icon: '👑', nameKey: 'ranking_badge_unstoppable' },
  { icon: '⭐', nameKey: 'ranking_badge_futstar' },
];

function getSeedAchievementCount(xpAmount: number): number {
  if (xpAmount >= 4000) return 7;
  if (xpAmount >= 3000) return 6;
  if (xpAmount >= 2000) return 5;
  if (xpAmount >= 1500) return 4;
  if (xpAmount >= 1000) return 3;
  if (xpAmount >= 500) return 2;
  if (xpAmount >= 100) return 1;
  return 0;
}

// ==============================================================
// Player Profile Modal
// ==============================================================

interface ProfileModalProps {
  player: LeaderboardEntry | null;
  onClose: () => void;
  colors: any;
  realAchievements: string[];
}

function PlayerProfileModal({ player, onClose, colors: c, realAchievements }: ProfileModalProps) {
  if (!player) return null;

  const initial = player.nickname.charAt(0).toUpperCase();
  const leagueData = player.league;

  // Build achievement grid (9 slots)
  let achievementSlots: { icon: string; name: string; unlocked: boolean }[];

  if (player.isMe) {
    // Real user: show actual achievements
    achievementSlots = ACHIEVEMENTS.map(ach => ({
      icon: ach.icon,
      name: t(`achievement_${ach.key}`),
      unlocked: realAchievements.includes(ach.key),
    }));
  } else {
    // Seed player: generate based on XP
    const unlockedCount = getSeedAchievementCount(player.xp);
    achievementSlots = GENERIC_ACHIEVEMENTS.map((ga, idx) => ({
      icon: ga.icon,
      name: t(ga.nameKey),
      unlocked: idx < unlockedCount,
    }));
  }

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => {}}
          style={[styles.modalCard, {
            backgroundColor: c.bgCard,
            borderColor: withOpacity(leagueData.color, 0.3),
          }]}
        >
          {/* Avatar */}
          <View style={[styles.modalAvatar, { backgroundColor: withOpacity(leagueData.color, 0.2), borderColor: leagueData.color }]}>
            <Text style={[styles.modalAvatarText, { color: leagueData.color }]}>{initial}</Text>
          </View>

          {/* Nickname & position */}
          <Text style={[styles.modalNickname, { color: c.textPrimary }]}>
            {player.nickname}{player.isMe ? ` ${t('ranking_you')}` : ''}
          </Text>
          <Text style={[styles.modalPosition, { color: c.textSecondary }]}>
            {translatePositionLabel(player.position)}
          </Text>

          {/* League badge */}
          <View style={[styles.modalLeagueBadge, { backgroundColor: withOpacity(leagueData.color, 0.12), borderColor: withOpacity(leagueData.color, 0.25) }]}>
            <Text style={styles.modalLeagueIcon}>{leagueData.icon}</Text>
            <Text style={[styles.modalLeagueName, { color: leagueData.color }]}>
              {t('ranking_league')} {leagueData.name}
            </Text>
          </View>

          {/* Stats row */}
          <View style={styles.modalStatsRow}>
            <View style={[styles.modalStatBox, { backgroundColor: c.bgElevated }]}>
              <Text style={[styles.modalStatValue, { color: c.accentYellow }]}>⚡ {player.xp}</Text>
              <Text style={[styles.modalStatLabel, { color: c.textSecondary }]}>{t('ranking_xp_total')}</Text>
            </View>
            <View style={[styles.modalStatBox, { backgroundColor: c.bgElevated }]}>
              <Text style={[styles.modalStatValue, { color: c.accentOrange }]}>🔥 {player.streak}</Text>
              <Text style={[styles.modalStatLabel, { color: c.textSecondary }]}>{t('ranking_streak_label')}</Text>
            </View>
          </View>

          {/* Achievements grid */}
          <Text style={[styles.modalAchTitle, { color: c.textMuted }]}>{t('ranking_achievements_section')}</Text>
          <View style={styles.modalAchGrid}>
            {achievementSlots.map((slot, i) => (
              <View key={i} style={[styles.modalAchSlot, { opacity: slot.unlocked ? 1 : 0.2 }]}>
                <Text style={styles.modalAchIcon}>{slot.icon}</Text>
                <Text style={[styles.modalAchName, { color: slot.unlocked ? c.textSecondary : c.textMuted }]} numberOfLines={1}>
                  {slot.name}
                </Text>
              </View>
            ))}
          </View>

          {/* Close button */}
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.7}
            style={[styles.modalCloseBtn, { borderColor: withOpacity(leagueData.color, 0.3) }]}
          >
            <Text style={[styles.modalCloseBtnText, { color: c.textSecondary }]}>{t('ranking_close')}</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: 100 },
  content: { padding: 14 },
  header: { alignItems: 'center', marginBottom: 14 },
  headerEmoji: { fontSize: 28, marginBottom: 4 },
  headerTitle: { fontSize: 16, fontWeight: '900' },
  headerSub: { fontSize: 11, marginTop: 2 },
  // League card
  leagueCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  leagueTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  leagueIcon: { fontSize: 30 },
  leagueInfo: { flex: 1 },
  leagueName: { fontSize: 16, fontWeight: '900' },
  leagueScore: { fontSize: 11, marginTop: 2 },
  leagueXPBadge: { alignItems: 'flex-end' },
  leagueXPText: { fontSize: 14, fontWeight: '900' },
  nextLeagueSection: { marginTop: 10, gap: 4 },
  nextLeagueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nextLeagueLabel: { fontSize: 10 },
  nextLeagueXP: { fontSize: 11, fontWeight: '800' },
  // Stats
  sectionLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8, marginTop: 12 },
  statsRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  statBox: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 8, alignItems: 'center', gap: 2, overflow: 'hidden' },
  statEmoji: { fontSize: 14 },
  statNum: { fontSize: 16, fontWeight: '900' },
  statLabel: { fontSize: 8, textAlign: 'center' },
  // League items
  leagueItem: { borderWidth: 1, borderLeftWidth: 3, borderRadius: 11, padding: 10, marginBottom: 5, flexDirection: 'row', alignItems: 'center', gap: 10 },
  leagueItemIcon: { fontSize: 22 },
  leagueItemInfo: { flex: 1 },
  leagueItemName: { fontSize: 14, fontWeight: '800' },
  leagueItemXP: { fontSize: 10, marginTop: 1 },
  currentBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  currentBadgeText: { fontSize: 9, fontWeight: '800' },
  leagueCheckmark: { fontSize: 16, fontWeight: '900' },
  // Next milestone
  nextMilestoneCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10, gap: 8 },
  nextMilestoneRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nextMilestoneIcon: { fontSize: 26 },
  nextMilestoneInfo: { flex: 1 },
  nextMilestoneLabel: { fontSize: 14, fontWeight: '800' },
  nextMilestoneXP: { fontSize: 10, marginTop: 2 },
  // Milestone list
  milestoneList: { gap: 5, marginBottom: 8 },
  milestoneItem: { borderWidth: 1, borderLeftWidth: 3, borderRadius: 10, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  milestoneIcon: { fontSize: 18 },
  milestoneInfo: { flex: 1 },
  milestoneName: { fontSize: 12, fontWeight: '700' },
  milestoneXP: { fontSize: 10 },
  milestoneCheck: { fontSize: 14, fontWeight: '900' },
  // Empty state
  emptyMilestone: { borderWidth: 1, borderRadius: 14, padding: 20, alignItems: 'center', gap: 6 },
  emptyMilestoneEmoji: { fontSize: 28 },
  emptyMilestoneText: { fontSize: 12, textAlign: 'center' },
  // Scoring
  scoringCard: { borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 4 },
  scoringTitle: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 4 },
  scoringText: { fontSize: 10, lineHeight: 16 },
  // Leaderboard
  nicknameBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  nicknameText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  nicknameBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 34,
    justifyContent: 'center',
  },
  nicknameBtnText: {
    fontSize: 11,
    fontWeight: '800',
  },
  leaderboard: { gap: 4, marginBottom: 8 },
  lbItem: { borderWidth: 1, borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden' },
  lbRank: { fontSize: 16, fontWeight: '900', width: 32, textAlign: 'center' },
  lbInfo: { flex: 1 },
  lbName: { fontSize: 13, fontWeight: '800' },
  lbPosition: { fontSize: 9, marginTop: 1 },
  lbRight: { alignItems: 'flex-end', gap: 2 },
  lbXP: { fontSize: 12, fontWeight: '900' },
  lbStreak: { fontSize: 9, fontWeight: '700' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { borderWidth: 1, borderRadius: 20, padding: 24, width: '100%', maxWidth: 360, alignItems: 'center', gap: 8 },
  modalAvatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  modalAvatarText: { fontSize: 26, fontWeight: '900' },
  modalNickname: { fontSize: 18, fontWeight: '900' },
  modalPosition: { fontSize: 11, marginTop: -2, marginBottom: 4 },
  modalLeagueBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 5, marginBottom: 4 },
  modalLeagueIcon: { fontSize: 18 },
  modalLeagueName: { fontSize: 12, fontWeight: '800' },
  modalStatsRow: { flexDirection: 'row', gap: 10, width: '100%', marginVertical: 6 },
  modalStatBox: { flex: 1, borderRadius: 12, padding: 10, alignItems: 'center', gap: 2 },
  modalStatValue: { fontSize: 16, fontWeight: '900' },
  modalStatLabel: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5 },
  modalAchTitle: { fontSize: 9, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 4, alignSelf: 'flex-start' },
  modalAchGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, width: '100%', marginTop: 6 },
  modalAchSlot: { width: (Dimensions.get('window').width - 48 - 48 - 12) / 3, alignItems: 'center', paddingVertical: 6, gap: 2 },
  modalAchIcon: { fontSize: 22 },
  modalAchName: { fontSize: 8, textAlign: 'center', fontWeight: '600' },
  modalCloseBtn: { marginTop: 10, borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 32, width: '100%', alignItems: 'center' },
  modalCloseBtnText: { fontSize: 14, fontWeight: '700' },
  bannerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'transparent',
    zIndex: 10,
  },
});
