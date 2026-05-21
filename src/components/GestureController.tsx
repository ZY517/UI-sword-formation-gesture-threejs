import { useEffect, useRef } from 'react';
import type { HandGestureResult } from '../hooks/useHandGesture';
import type { GestureType } from '../utils/gestureUtils';

interface GestureControllerProps {
  gesture: HandGestureResult;
  onGesture: (gesture: GestureType) => void;
}

export default function GestureController({ gesture, onGesture }: GestureControllerProps) {
  const lastGestureRef = useRef<GestureType>('NONE');

  useEffect(() => {
    if (gesture.gesture !== 'NONE' && gesture.gesture !== lastGestureRef.current) {
      lastGestureRef.current = gesture.gesture;
      onGesture(gesture.gesture);
    }
  }, [gesture.gesture, onGesture]);

  return null;
}
