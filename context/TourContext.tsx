// FutStar — Global Tour Context
// Controls first-time interactive spotlight guided tour state & target refs

import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  TOUR_STEPS,
  TOUR_STORAGE_KEY,
  type TourStepData,
  type TourTargetKey,
} from '../components/AppTour/tourSteps';

export interface TargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MeasurableNode {
  measureInWindow?: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
}

interface TourContextValue {
  isVisible: boolean;
  currentStepIndex: number;
  totalSteps: number;
  currentStep: TourStepData;
  startTour: () => void;
  nextStep: () => Promise<void>;
  skipTour: () => Promise<void>;
  completeTour: () => Promise<void>;
  registerTarget: (key: TourTargetKey, ref: RefObject<MeasurableNode | null>) => void;
  measureTarget: (
    key: TourTargetKey,
    overlayRef: RefObject<MeasurableNode | null>,
  ) => Promise<TargetRect | null>;
}

const TourContext = createContext<TourContextValue | null>(null);

export function useTour(): TourContextValue {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error('useTour must be used within TourProvider');
  return ctx;
}

export function TourProvider({ children }: { children: ReactNode }) {
  const [isVisible, setIsVisible] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const targetRefs = useRef<Partial<Record<TourTargetKey, RefObject<MeasurableNode | null>>>>({});

  const registerTarget = useCallback(
    (key: TourTargetKey, ref: RefObject<MeasurableNode | null>) => {
      targetRefs.current[key] = ref;
    },
    [],
  );

  const measureTarget = useCallback(
    (
      key: TourTargetKey,
      overlayRef: RefObject<MeasurableNode | null>,
    ): Promise<TargetRect | null> => {
      return new Promise((resolve) => {
        const targetNode = targetRefs.current[key]?.current;
        const measureFn = targetNode?.measureInWindow;
        if (!targetNode || typeof measureFn !== 'function') {
          resolve(null);
          return;
        }

        const measureRelative = (ox: number, oy: number) => {
          measureFn.call(targetNode, (tx, ty, tw, th) => {
            if (!tw || !th) {
              resolve(null);
              return;
            }
            resolve({
              x: tx - ox,
              y: ty - oy,
              width: tw,
              height: th,
            });
          });
        };

        const overlayNode = overlayRef.current;
        if (overlayNode && typeof overlayNode.measureInWindow === 'function') {
          overlayNode.measureInWindow((ox, oy) => {
            measureRelative(ox || 0, oy || 0);
          });
        } else {
          measureRelative(0, 0);
        }
      });
    },
    [],
  );

  const finishTour = useCallback(async () => {
    try {
      await AsyncStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage failure so user is never blocked inside the tour
    }
    setIsVisible(false);
    setCurrentStepIndex(0);
  }, []);

  const startTour = useCallback(() => {
    setCurrentStepIndex(0);
    setIsVisible(true);
  }, []);

  const nextStep = useCallback(async () => {
    if (currentStepIndex >= TOUR_STEPS.length - 1) {
      await finishTour();
      return;
    }
    setCurrentStepIndex(currentStepIndex + 1);
  }, [currentStepIndex, finishTour]);

  const skipTour = useCallback(async () => {
    await finishTour();
  }, [finishTour]);

  const completeTour = useCallback(async () => {
    await finishTour();
  }, [finishTour]);

  return (
    <TourContext.Provider
      value={{
        isVisible,
        currentStepIndex,
        totalSteps: TOUR_STEPS.length,
        currentStep: TOUR_STEPS[currentStepIndex] ?? TOUR_STEPS[0],
        startTour,
        nextStep,
        skipTour,
        completeTour,
        registerTarget,
        measureTarget,
      }}
    >
      {children}
    </TourContext.Provider>
  );
}
