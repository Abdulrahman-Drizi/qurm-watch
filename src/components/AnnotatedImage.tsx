import React, { useState } from 'react';
import { DetectionBox } from '../types';

interface AnnotatedImageProps {
  src: string;
  alt: string;
  detections?: DetectionBox[];
  compact?: boolean;
}

export const AnnotatedImage: React.FC<AnnotatedImageProps> = ({
  src,
  alt,
  detections = [],
  compact = false,
}) => {
  const [showOverlay, setShowOverlay] = useState(true);

  return (
    <div className={`annotated-frame ${compact ? 'annotated-frame--compact' : ''}`}>
      <img src={src} alt={alt} className="annotated-frame__img" />
      {showOverlay && detections.length > 0 && (
        <svg
          className="annotated-frame__svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-label="AI detection bounding boxes"
        >
          {detections.map((box) => {
            const [x, y, w, h] = box.bbox;
            const stroke = box.isNatural ? '#10b981' : '#f59e0b';
            const fill = box.isNatural
              ? 'rgba(16, 185, 129, 0.10)'
              : 'rgba(245, 158, 11, 0.16)';
            return (
              <g key={box.id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={0.9}
                  strokeDasharray={box.isNatural ? '2.2 1.4' : undefined}
                  rx={1.2}
                />
                <rect
                  x={x}
                  y={Math.max(0, y - 5.2)}
                  width={Math.min(100 - x, Math.max(24, box.label.length * 1.45))}
                  height={5.2}
                  fill={box.isNatural ? '#065f46' : '#92400e'}
                  rx={0.8}
                />
                <text
                  x={x + 1.2}
                  y={Math.max(3.6, y - 1.5)}
                  fill="#ffffff"
                  fontSize="2.8"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="600"
                >
                  {box.label} ({box.confidence}%)
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {detections.length > 0 && (
        <button
          type="button"
          className="annotated-frame__toggle"
          onClick={() => setShowOverlay((v) => !v)}
        >
          {showOverlay ? 'Hide AI Boxes' : 'Show AI Boxes'}
        </button>
      )}
    </div>
  );
};
