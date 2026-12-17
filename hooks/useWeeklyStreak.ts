// FutStar — Hook da Sequência Semanal
// Lê workoutHistory do contexto e a meta semanal de services/weeklyGoal.ts

import { useEffect, useMemo, useState } from 'react';
import { useAppContext } from '../store/progress';
import { auth } from '../services/firebase';
import {
  DEFAULT_WEEKLY_GOAL,
  getWeeklyGoal,
  subscribeWeeklyGoal,
} from '../services/weeklyGoal';
import { getWeeklyStreak, type WeeklyStreakResult } from '../utils/weeklyStreak';

export function useWeeklyStreak(): WeeklyStreakResult {
  const { workoutHistory } = useAppContext();
  const [goal, setGoal] = useState<number>(DEFAULT_WEEKLY_GOAL);

  const uid = auth?.currentUser?.uid ?? null;

  useEffect(() => {
    let active = true;
    getWeeklyGoal(uid)
      .then((g) => {
        if (active) setGoal(g);
      })
      .catch(() => {});

    const unsub = subscribeWeeklyGoal((newGoal) => {
      if (active) setGoal(newGoal);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [uid]);

  return useMemo(
    () => getWeeklyStreak(workoutHistory, goal),
    [workoutHistory, goal],
  );
}
