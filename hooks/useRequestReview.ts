// FutStar — Hook useRequestReview
// Solicita avaliação na Play Store a partir do 5º treino, com cooldown de 30 dias

import * as StoreReview from 'expo-store-review';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_REVIEW_KEY = '@futstar_last_review_request';
const COOLDOWN_DAYS = 30;
export const MIN_WORKOUTS_FOR_REVIEW = 5;

export function useRequestReview() {
  const requestReview = async (completedWorkoutsCount: number): Promise<boolean> => {
    try {
      if (
        !Number.isFinite(completedWorkoutsCount) ||
        completedWorkoutsCount < MIN_WORKOUTS_FOR_REVIEW
      ) {
        return false;
      }
      const isAvailable = await StoreReview.isAvailableAsync();
      if (!isAvailable) return false;
      const last = await AsyncStorage.getItem(LAST_REVIEW_KEY);
      if (last) {
        const lastMs = parseInt(last, 10);
        if (Number.isFinite(lastMs)) {
          const days = (Date.now() - lastMs) / 86400000;
          if (days < COOLDOWN_DAYS) return false;
        }
      }
      await StoreReview.requestReview();
      await AsyncStorage.setItem(LAST_REVIEW_KEY, Date.now().toString());
      return true;
    } catch {
      return false;
    }
  };
  return { requestReview };
}
