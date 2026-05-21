import type { NormalizedLandmark } from '@mediapipe/tasks-vision';

export type GestureType =
  | 'NONE'
  | 'OPEN_PALM'
  | 'FIST'
  | 'POINT'
  | 'SWIPE_LEFT'
  | 'SWIPE_RIGHT'
  | 'TWO_HANDS_OPEN'
  | 'TWO_HANDS_CLOSE';

export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

function dist3D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function isFingerExtended(
  landmarks: NormalizedLandmark[],
  tipIdx: number,
  pipIdx: number,
  mcpIdx: number
): boolean {
  const tip = landmarks[tipIdx];
  const pip = landmarks[pipIdx];
  const mcp = landmarks[mcpIdx];
  const wrist = landmarks[0];

  const tipToWrist = dist3D(tip, wrist);
  const pipToWrist = dist3D(pip, wrist);
  const mcpToWrist = dist3D(mcp, wrist);

  const tipToPip = dist3D(tip, pip);
  const pipToMcp = dist3D(pip, mcp);

  const handSize = mcpToWrist;
  if (handSize < 0.01) return false;

  return tipToPip / handSize > 0.25 && tipToWrist > pipToWrist * 0.95;
}

function isThumbExtended(landmarks: NormalizedLandmark[]): boolean {
  const tip = landmarks[4];
  const ip = landmarks[3];
  const mcp = landmarks[2];
  const wrist = landmarks[0];

  const tipToWrist = dist3D(tip, wrist);
  const ipToWrist = dist3D(ip, wrist);
  const mcpToWrist = dist3D(mcp, wrist);

  const handSize = mcpToWrist;
  if (handSize < 0.01) return false;

  return tipToWrist / handSize > 0.4 && tipToWrist > mcpToWrist * 0.9;
}

export function classifySingleHand(landmarks: NormalizedLandmark[]): GestureType {
  if (landmarks.length < 21) return 'NONE';

  const indexExt = isFingerExtended(landmarks, 8, 7, 5);
  const middleExt = isFingerExtended(landmarks, 12, 11, 9);
  const ringExt = isFingerExtended(landmarks, 16, 15, 13);
  const pinkyExt = isFingerExtended(landmarks, 20, 19, 17);
  const thumbExt = isThumbExtended(landmarks);

  const allFingersExt = indexExt && middleExt && ringExt && pinkyExt;
  const allFingersCurled = !indexExt && !middleExt && !ringExt && !pinkyExt && !thumbExt;

  if (allFingersExt) return 'OPEN_PALM';
  if (allFingersCurled) return 'FIST';
  if (indexExt && !middleExt && !ringExt && !pinkyExt) return 'POINT';
  if (indexExt && middleExt && !ringExt && !pinkyExt) return 'POINT';

  return 'NONE';
}

export function classifyTwoHands(
  hand1: NormalizedLandmark[],
  hand2: NormalizedLandmark[]
): GestureType {
  const g1 = classifySingleHand(hand1);
  const g2 = classifySingleHand(hand2);

  if (g1 === 'OPEN_PALM' && g2 === 'OPEN_PALM') return 'TWO_HANDS_OPEN';
  if (g1 === 'FIST' && g2 === 'FIST') return 'TWO_HANDS_CLOSE';

  const wrist1 = hand1[0];
  const wrist2 = hand2[0];
  const dist = dist3D(wrist1, wrist2);
  const handSize = dist3D(hand1[5], hand1[0]) + dist3D(hand2[5], hand2[0]);

  if (dist < handSize * 0.6) {
    if (g1 === 'FIST' && g2 === 'FIST') return 'TWO_HANDS_CLOSE';
    if (g1 === 'OPEN_PALM' && g2 === 'OPEN_PALM') return 'TWO_HANDS_CLOSE';
  }

  if (g1 === 'OPEN_PALM' && g2 === 'OPEN_PALM' && dist > handSize * 1.5) {
    return 'TWO_HANDS_OPEN';
  }

  return 'NONE';
}

export function detectSwipe(
  currentX: number,
  history: number[]
): 'SWIPE_LEFT' | 'SWIPE_RIGHT' | null {
  if (history.length < 3) return null;

  const recent = history.slice(-3);
  const dx = recent[recent.length - 1] - recent[0];

  const threshold = 0.08;
  if (dx > threshold) return 'SWIPE_RIGHT';
  if (dx < -threshold) return 'SWIPE_LEFT';
  return null;
}

export class GestureSmoother {
  private history: GestureType[] = [];
  private readonly historySize: number;
  private cooldownUntil = 0;
  private readonly cooldownMs: number;
  private lastGesture: GestureType = 'NONE';
  private swipeHistory: number[] = [];
  private readonly swipeWindow = 10;

  constructor(historySize = 5, cooldownMs = 600) {
    this.historySize = historySize;
    this.cooldownMs = cooldownMs;
  }

  update(current: GestureType, handX: number, now: number): GestureType | null {
    this.history.push(current);
    if (this.history.length > this.historySize) {
      this.history.shift();
    }

    this.swipeHistory.push(handX);
    if (this.swipeHistory.length > this.swipeWindow) {
      this.swipeHistory.shift();
    }

    if (now < this.cooldownUntil) return null;

    const counts = new Map<GestureType, number>();
    for (const g of this.history) {
      counts.set(g, (counts.get(g) || 0) + 1);
    }

    let maxCount = 0;
    let maxGesture: GestureType = 'NONE';
    for (const [g, c] of counts) {
      if (c > maxCount && g !== 'NONE') {
        maxCount = c;
        maxGesture = g;
      }
    }

    const swipe = detectSwipe(handX, this.swipeHistory);
    if (swipe) {
      maxGesture = swipe;
      maxCount = this.historySize;
    }

    const threshold = Math.ceil(this.historySize * 0.6);
    if (maxCount >= threshold && maxGesture !== this.lastGesture) {
      this.lastGesture = maxGesture;
      this.cooldownUntil = now + this.cooldownMs;
      this.history = [];
      return maxGesture;
    }

    return null;
  }

  reset(): void {
    this.history = [];
    this.swipeHistory = [];
    this.lastGesture = 'NONE';
  }
}
