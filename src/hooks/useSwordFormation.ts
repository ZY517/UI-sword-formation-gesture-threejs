import { useState, useRef, useCallback, useEffect } from 'react';
import { lerp, clamp } from '../utils/mathUtils';
import type { GestureType } from '../utils/gestureUtils';

export type FormationState =
  | 'orbit'
  | 'converging'
  | 'diffusing'
  | 'ultimate'
  | 'shielding'
  | 'maxburst';

export interface FormationParams {
  radius: number;
  speed: number;
  swayIntensity: number;
  ultimateProgress: number;
  shieldIntensity: number;
}

export interface UseSwordFormationReturn {
  state: FormationState;
  transitionProgress: number;
  params: FormationParams;
  actions: {
    setSwordCount: (n: number) => void;
    setRadius: (r: number) => void;
    setSpeed: (s: number) => void;
    converge: () => void;
    diffuse: () => void;
    triggerUltimate: () => void;
    shield: () => void;
    maxburst: () => void;
    reset: () => void;
    handleGesture: (g: GestureType) => void;
  };
  swordCount: number;
  setSwordCount: (n: number) => void;
}

const SWORD_COUNT_MIN = 50;
const SWORD_COUNT_MAX = 800;
const RADIUS_MIN = 2;
const RADIUS_MAX = 20;
const SPEED_MIN = 0.05;
const SPEED_MAX = 3;

export function useSwordFormation(): UseSwordFormationReturn {
  const [state, setState] = useState<FormationState>('orbit');
  const [transitionProgress, setTransitionProgress] = useState(0);
  const [swordCount, setSwordCount] = useState(300);
  const [radius, setRadius] = useState(8);
  const [speed, setSpeed] = useState(0.5);
  const [swayIntensity, setSwayIntensity] = useState(0);

  const animRef = useRef<number>(0);
  const progressRef = useRef(0);
  const startTimeRef = useRef(0);
  const stateRef = useRef<FormationState>('orbit');
  const pendingStateRef = useRef<FormationState | null>(null);
  const lastTapRef = useRef(0);

  const transitionDuration = 2000;
  const ultimateDuration = 4000;

  const updateProgress = useCallback(() => {
    const elapsed = performance.now() - startTimeRef.current;
    const duration =
      stateRef.current === 'ultimate'
        ? ultimateDuration
        : stateRef.current === 'shielding'
        ? 1500
        : transitionDuration;

    let t = Math.min(elapsed / duration, 1);

    if (stateRef.current === 'converging') {
      progressRef.current = lerp(progressRef.current, 1, 0.05);
      setTransitionProgress(progressRef.current);
    } else if (stateRef.current === 'diffusing') {
      progressRef.current = lerp(progressRef.current, 1, 0.03);
      setTransitionProgress(progressRef.current);
    } else if (stateRef.current === 'ultimate') {
      setTransitionProgress(t);

      if (t >= 1) {
        setState('orbit');
        stateRef.current = 'orbit';
        progressRef.current = 0;
        setTransitionProgress(0);
        return;
      }
    } else if (stateRef.current === 'shielding') {
      progressRef.current = lerp(progressRef.current, 1, 0.04);
      setTransitionProgress(progressRef.current);
    } else if (stateRef.current === 'maxburst') {
      setTransitionProgress(t);
      if (t >= 1) {
        setState('orbit');
        stateRef.current = 'orbit';
        progressRef.current = 0;
        setTransitionProgress(0);
        return;
      }
    } else {
      progressRef.current = lerp(progressRef.current, 0, 0.05);
      setTransitionProgress(progressRef.current);
    }

    animRef.current = requestAnimationFrame(updateProgress);
  }, []);

  useEffect(() => {
    if (state !== 'orbit') {
      startTimeRef.current = performance.now();
      cancelAnimationFrame(animRef.current);
      animRef.current = requestAnimationFrame(updateProgress);
    }
    return () => cancelAnimationFrame(animRef.current);
  }, [state, updateProgress]);

  const setStateSafe = useCallback((newState: FormationState) => {
    setState(newState);
    stateRef.current = newState;
    startTimeRef.current = performance.now();
  }, []);

  const converge = useCallback(() => {
    setStateSafe('converging');
  }, [setStateSafe]);

  const diffuse = useCallback(() => {
    setStateSafe('diffusing');
  }, [setStateSafe]);

  const triggerUltimate = useCallback(() => {
    if (stateRef.current === 'ultimate') return;
    progressRef.current = 0;
    setStateSafe('ultimate');
  }, [setStateSafe]);

  const shield = useCallback(() => {
    setStateSafe('shielding');
  }, [setStateSafe]);

  const maxburst = useCallback(() => {
    progressRef.current = 0;
    setStateSafe('maxburst');
  }, [setStateSafe]);

  const reset = useCallback(() => {
    setStateSafe('orbit');
  }, [setStateSafe]);

  const handleGesture = useCallback(
    (gesture: GestureType) => {
      if (state === 'ultimate' || state === 'maxburst') return;

      switch (gesture) {
        case 'OPEN_PALM':
          diffuse();
          break;
        case 'FIST':
          converge();
          break;
        case 'POINT':
          triggerUltimate();
          break;
        case 'SWIPE_LEFT':
          setSpeed((s) => clamp(s - 0.3, SPEED_MIN, SPEED_MAX));
          setSwayIntensity(-0.5);
          break;
        case 'SWIPE_RIGHT':
          setSpeed((s) => clamp(s + 0.3, SPEED_MIN, SPEED_MAX));
          setSwayIntensity(0.5);
          break;
        case 'TWO_HANDS_OPEN':
          maxburst();
          break;
        case 'TWO_HANDS_CLOSE':
          shield();
          break;
        default:
          break;
      }
    },
    [state, diffuse, converge, triggerUltimate, maxburst, shield]
  );

  useEffect(() => {
    if (swayIntensity !== 0) {
      const timer = setTimeout(() => setSwayIntensity(0), 1000);
      return () => clearTimeout(timer);
    }
  }, [swayIntensity]);

  const setRadiusSafe = useCallback((r: number) => {
    setRadius(clamp(r, RADIUS_MIN, RADIUS_MAX));
  }, []);

  const setSpeedSafe = useCallback((s: number) => {
    setSpeed(clamp(s, SPEED_MIN, SPEED_MAX));
  }, []);

  const setSwordCountSafe = useCallback((n: number) => {
    setSwordCount(Math.round(clamp(n, SWORD_COUNT_MIN, SWORD_COUNT_MAX)));
  }, []);

  const progress = state === 'converging' ? progressRef.current : transitionProgress;

  return {
    state,
    transitionProgress: progress,
    params: { radius, speed, swayIntensity, ultimateProgress: progress, shieldIntensity: progress },
    actions: {
      setSwordCount: setSwordCountSafe,
      setRadius: setRadiusSafe,
      setSpeed: setSpeedSafe,
      converge,
      diffuse,
      triggerUltimate,
      shield,
      maxburst,
      reset,
      handleGesture,
    },
    swordCount,
    setSwordCount: setSwordCountSafe,
  };
}
