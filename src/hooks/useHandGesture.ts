import { useRef, useState, useCallback, useEffect } from 'react';
import { HandLandmarker, FilesetResolver, type NormalizedLandmark } from '@mediapipe/tasks-vision';
import { classifySingleHand, classifyTwoHands, GestureSmoother, type GestureType } from '../utils/gestureUtils';

export interface HandGestureResult {
  gesture: GestureType;
  landmarks: NormalizedLandmark[][];
  isTracking: boolean;
  isCameraReady: boolean;
  error: string | null;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
}

export function useHandGesture(): HandGestureResult {
  const [gesture, setGesture] = useState<GestureType>('NONE');
  const [landmarks, setLandmarks] = useState<NormalizedLandmark[][]>([]);
  const [isTracking, setIsTracking] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number>(0);
  const smootherRef = useRef(new GestureSmoother(5, 600));
  const lastTimestampRef = useRef(0);
  const swipeXRef = useRef(0);

  const processFrame = useCallback(() => {
    const video = videoRef.current;
    const landmarker = handLandmarkerRef.current;
    if (!video || !landmarker || video.readyState < 2) {
      animFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }

    const now = performance.now();
    const detections = landmarker.detectForVideo(video, now);

    let currentGesture: GestureType = 'NONE';
    const currentLandmarks: NormalizedLandmark[][] = [];

    if (detections.landmarks && detections.landmarks.length > 0) {
      setIsTracking(true);

      for (const lm of detections.landmarks) {
        currentLandmarks.push(lm as NormalizedLandmark[]);
      }

      if (detections.landmarks.length === 1) {
        const landmarks = detections.landmarks[0] as NormalizedLandmark[];
        currentGesture = classifySingleHand(landmarks);
        if (landmarks[0]) swipeXRef.current = landmarks[0].x;
      } else if (detections.landmarks.length >= 2) {
        const h1 = detections.landmarks[0] as NormalizedLandmark[];
        const h2 = detections.landmarks[1] as NormalizedLandmark[];
        currentGesture = classifyTwoHands(h1, h2);
        if (h1[0]) swipeXRef.current = h1[0].x;
      }

      const smoothed = smootherRef.current.update(currentGesture, swipeXRef.current, now);
      if (smoothed) {
        setGesture(smoothed);
      }
    } else {
      setIsTracking(false);
    }

    setLandmarks(currentLandmarks);
    lastTimestampRef.current = now;
    animFrameRef.current = requestAnimationFrame(processFrame);
  }, []);

  const startCamera = useCallback(async () => {
    try {
      setError(null);

      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm/'
      );

      const handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
      });

      handLandmarkerRef.current = handLandmarker;

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });

      streamRef.current = stream;

      const video = document.createElement('video');
      video.srcObject = stream;
      video.playsInline = true;
      video.muted = true;
      video.setAttribute('playsinline', '');
      video.crossOrigin = 'anonymous';
      videoRef.current = video;

      await video.play();
      setIsCameraReady(true);
      animFrameRef.current = requestAnimationFrame(processFrame);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '摄像头启动失败';
      setError(message);
      console.warn('Camera/MediaPipe error:', message);
    }
  }, [processFrame]);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current = null;
    }
    handLandmarkerRef.current?.close();
    handLandmarkerRef.current = null;
    setIsCameraReady(false);
    setIsTracking(false);
    setGesture('NONE');
    setLandmarks([]);
    smootherRef.current.reset();
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    gesture,
    landmarks,
    isTracking,
    isCameraReady,
    error,
    startCamera,
    stopCamera,
  };
}
