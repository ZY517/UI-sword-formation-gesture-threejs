import React, { useRef, useEffect, useState } from 'react';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { HAND_CONNECTIONS } from '../utils/gestureUtils';

interface CameraPreviewProps {
  landmarks: NormalizedLandmark[][];
  isCameraReady: boolean;
  isTracking: boolean;
  stream: MediaStream | null; // We'll get this from the parent
}

// Canvas overlay drawing
function drawHand(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  width: number,
  height: number
) {
  if (landmarks.length < 21) return;
  const w = width;
  const h = height;

  // Draw connections
  ctx.strokeStyle = 'rgba(0, 255, 170, 0.6)';
  ctx.lineWidth = 2;
  for (const [i, j] of HAND_CONNECTIONS) {
    if (i >= landmarks.length || j >= landmarks.length) continue;
    ctx.beginPath();
    ctx.moveTo(landmarks[i].x * w, landmarks[i].y * h);
    ctx.lineTo(landmarks[j].x * w, landmarks[j].y * h);
    ctx.stroke();
  }

  // Draw landmarks
  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    const x = lm.x * w;
    const y = lm.y * h;

    // Fingertips are larger
    const isTip = [4, 8, 12, 16, 20].includes(i);
    ctx.beginPath();
    ctx.arc(x, y, isTip ? 5 : 3, 0, Math.PI * 2);

    if (isTip) {
      ctx.fillStyle = '#FFD700';
    } else {
      ctx.fillStyle = '#4488FF';
    }
    ctx.fill();

    if (isTip) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

export default function CameraPreview({
  landmarks,
  isCameraReady,
  isTracking,
}: CameraPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [hasCamera, setHasCamera] = useState(false);
  const [visible, setVisible] = useState(true);

  // Start camera
  useEffect(() => {
    if (!isCameraReady || streamRef.current) return;

    navigator.mediaDevices
      .getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' } })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setHasCamera(true);
      })
      .catch(() => {
        setHasCamera(false);
      });

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isCameraReady]);

  // Draw landmarks on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf: number;
    const draw = () => {
      if (!video || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);

      // Draw mirrored video
      ctx.save();
      ctx.scale(-1, 1);
      ctx.translate(-w, 0);
      ctx.drawImage(video, 0, 0, w, h);
      ctx.restore();

      // Draw landmarks if available
      if (landmarks.length > 0) {
        for (const handLm of landmarks) {
          drawHand(ctx, handLm, w, h);
        }
      }

      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => cancelAnimationFrame(raf);
  }, [landmarks]);

  if (!visible || !isCameraReady) return null;

  return (
    <div className={`camera-preview ${!hasCamera ? 'hidden' : ''}`}>
      <div className="camera-header">
        <span className="camera-dot" />
        <span className="camera-text">
          {isTracking ? '手势识别中' : '等待手势...'}
        </span>
        <button className="camera-close" onClick={() => setVisible(false)}>
          ×
        </button>
      </div>
      <div className="camera-feed">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="camera-video"
        />
        <canvas
          ref={canvasRef}
          width={320}
          height={240}
          className="camera-canvas"
        />
      </div>
    </div>
  );
}
