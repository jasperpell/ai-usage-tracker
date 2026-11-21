import React, { useRef, useState, useLayoutEffect } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { TierDefinition } from '../types/usage';

interface SegmentedProgressBarProps {
  tiers: TierDefinition[];
  currentTierId: string;
  currentUsage: number;
  brandColor: string;
  isEditing: boolean;
  isProportional?: boolean;
  isCompact?: boolean;
  unit?: string;
  independentPlans?: boolean;
  planNote?: string;
  onUsageChange?: (usage: number, tierId?: string) => void;
  onSelectTier?: (tierId: string) => void;
}

export const SegmentedProgressBar: React.FC<SegmentedProgressBarProps> = ({
  tiers,
  currentTierId,
  currentUsage,
  brandColor,
  isEditing,
  isProportional = true,
  isCompact = false,
  unit,
  independentPlans = false,
  planNote,
  onUsageChange,
  onSelectTier,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const spanRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [hiddenSpans, setHiddenSpans] = useState<Set<number>>(new Set());

  // Find active tier object and index
  const currentTierIndex = tiers.findIndex((t) => t.id === currentTierId);
  const activeTierIndex = currentTierIndex;
  const currentTierObj = activeTierIndex >= 0 ? tiers[activeTierIndex] : tiers[0];
  const maxThreshold = currentTierObj ? currentTierObj.threshold : 100;
  const maxTotalThreshold = tiers.length > 0 ? tiers[tiers.length - 1].threshold : 100;

  useLayoutEffect(() => {
    const checkOverlap = () => {
      if (!trackRef.current) return;
      const trackRect = trackRef.current.getBoundingClientRect();
      const trackLeft = trackRect.left;

      // Reset transforms to measure natural bounds
      for (let i = 0; i < spanRefs.current.length; i++) {
        const span = spanRefs.current[i];
        if (span) span.style.transform = 'none';
      }

      const newHiddenSpans = new Set<number>();
      let maxRight = -Infinity;
      
      for (let i = 0; i < spanRefs.current.length; i++) {
        const span = spanRefs.current[i];
        if (span) {
           const rect = span.getBoundingClientRect();
           if (rect.width === 0) continue;
           
           let offset = 0;
           if (rect.left < trackLeft) {
              offset = trackLeft - rect.left;
           }
           
           const adjustedLeft = rect.left + offset;
           const adjustedRight = rect.right + offset;
           
           if (adjustedLeft < maxRight + 2) {
              newHiddenSpans.add(i);
           } else {
              if (offset !== 0) {
                 span.style.transform = `translateX(${offset}px)`;
              }
              maxRight = adjustedRight;
           }
        }
      }
      
      setHiddenSpans(prev => {
        if (prev.size !== newHiddenSpans.size) return newHiddenSpans;
        for (let v of prev) { if (!newHiddenSpans.has(v)) return newHiddenSpans; }
        return prev;
      });
    };
    
    const observer = new ResizeObserver(() => checkOverlap());
    if (trackRef.current) observer.observe(trackRef.current);
    
    // Observe individual segments so overlap is recalculated during CSS width transitions
    spanRefs.current.forEach(span => {
      if (span && span.parentElement) {
        observer.observe(span.parentElement);
      }
    });
    
    window.addEventListener('resize', checkOverlap);
    checkOverlap();
    
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', checkOverlap);
    };
  }, [tiers, isProportional, maxTotalThreshold]);

  // Helper to compute min/max thresholds for segment idx
  const getSegmentRange = (idx: number) => {
    const min = idx === 0 ? 0 : tiers[idx - 1].threshold;
    const max = tiers[idx].threshold;
    return { min, max };
  };

  // Helper to compute proportional or equal width percentage for segment idx
  const getSegmentWidthPct = (idx: number) => {
    if (independentPlans && isProportional) {
      const total = tiers.reduce((sum, tier) => sum + (tier.proportionalWeight ?? 1), 0);
      return total > 0 ? ((tiers[idx].proportionalWeight ?? 1) / total) * 100 : 100 / tiers.length;
    }
    if (!isProportional) {
      return tiers.length > 0 ? 100 / tiers.length : 100;
    }
    const { min, max } = getSegmentRange(idx);
    const span = max - min;
    return maxTotalThreshold > 0 ? (span / maxTotalThreshold) * 100 : 100 / tiers.length;
  };

  // Calculate percentage within current active tier (0 - 100%)
  const percentage = Math.min(100, Math.max(0, Math.round((currentUsage / maxThreshold) * 100)));

  // Fill line percentage across entire bar track
  let fillLinePct = 0;
  if (independentPlans) {
    // The entered percentage is independent of the visual plan weights.
    const unlockedWidth = tiers.slice(0, activeTierIndex + 1).reduce((sum, _, idx) => sum + getSegmentWidthPct(idx), 0);
    fillLinePct = activeTierIndex >= 0 ? (percentage / 100) * unlockedWidth : 0;
  } else if (isProportional) {
    fillLinePct = maxTotalThreshold > 0 ? Math.min(100, Math.max(0, (currentUsage / maxTotalThreshold) * 100)) : 0;
  } else if (tiers.length > 0) {
    let usageTierIdx = tiers.findIndex((t) => currentUsage <= t.threshold);
    if (usageTierIdx === -1) usageTierIdx = tiers.length - 1;

    const minVal = usageTierIdx === 0 ? 0 : tiers[usageTierIdx - 1].threshold;
    const maxVal = tiers[usageTierIdx].threshold;
    const span = maxVal - minVal;
    const fractionInTier = span > 0 ? Math.min(1, Math.max(0, (currentUsage - minVal) / span)) : 0;

    fillLinePct = Math.min(100, Math.max(0, ((usageTierIdx + fractionInTier) / tiers.length) * 100));
  }

  // Interpolate color smoothly from brandColor -> orange -> red
  const getSmoothColor = (pct: number, brand: string): string => {
    const interpolate = (c1: string, c2: string, f: number) => {
      const hex1 = c1.replace('#', '');
      const hex2 = c2.replace('#', '');
      const r1 = parseInt(hex1.substring(0, 2), 16);
      const g1 = parseInt(hex1.substring(2, 4), 16);
      const b1 = parseInt(hex1.substring(4, 6), 16);
      const r2 = parseInt(hex2.substring(0, 2), 16);
      const g2 = parseInt(hex2.substring(2, 4), 16);
      const b2 = parseInt(hex2.substring(4, 6), 16);
      const r_val = Math.round(r1 + (r2 - r1) * f);
      const g_val = Math.round(g1 + (g2 - g1) * f);
      const b_val = Math.round(b1 + (b2 - b1) * f);
      return `#${r_val.toString(16).padStart(2, '0')}${g_val.toString(16).padStart(2, '0')}${b_val.toString(16).padStart(2, '0')}`;
    };

    if (pct < 50) {
      return brand;
    } else if (pct < 80) {
      const factor = (pct - 50) / 30;
      return interpolate(brand, '#f59e0b', factor);
    } else {
      const factor = Math.min(1, (pct - 80) / 20);
      return interpolate('#f59e0b', '#ef4444', factor);
    }
  };

  const fillColor = getSmoothColor(percentage, brandColor);
  const glowColor = percentage >= 95 
    ? '0 0 16px rgba(239, 68, 68, 0.8)'
    : percentage >= 80
      ? '0 0 14px rgba(245, 158, 11, 0.7)'
      : `0 0 12px ${fillColor}80`;

  // Helper to determine segment index from X coordinate
  const getSegIndexFromClientX = (clientX: number): number => {
    if (!trackRef.current) return -1;
    const rect = trackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return -1;

    const rawRatio = (clientX - rect.left) / rect.width;
    const ratio = Math.max(0, Math.min(1, rawRatio));

    if (independentPlans) {
      let boundary = 0;
      for (let idx = 0; idx < tiers.length; idx++) {
        boundary += getSegmentWidthPct(idx) / 100;
        if (ratio < boundary) return idx;
      }
      return tiers.length - 1;
    } else if (isProportional) {
      const targetUsage = ratio * maxTotalThreshold;
      let segIndex = tiers.findIndex((t) => targetUsage <= t.threshold);
      if (segIndex === -1) segIndex = tiers.length - 1;
      return segIndex;
    } else {
      let segIndex = Math.floor(ratio * tiers.length);
      if (segIndex >= tiers.length) segIndex = tiers.length - 1;
      return segIndex;
    }
  };

  // Pointer drag calculation helper
  const updateUsageFromPointer = (clientX: number) => {
    if (!trackRef.current || !onUsageChange) return;
    const rect = trackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;

    const rawRatio = (clientX - rect.left) / rect.width;
    const ratio = Math.max(0, Math.min(1, rawRatio));

    if (independentPlans) {
      if (activeTierIndex < 0) return;
      const unlockedRatio = tiers.slice(0, activeTierIndex + 1).reduce((sum, _, idx) => sum + getSegmentWidthPct(idx), 0) / 100;
      const newUsage = Math.round(Math.min(1, ratio / unlockedRatio) * maxThreshold);
      onUsageChange(newUsage, currentTierId);
      return;
    }

    let targetSegIndex: number;
    let targetUsage: number;

    if (isProportional) {
      targetUsage = ratio * maxTotalThreshold;
      targetSegIndex = tiers.findIndex((t) => targetUsage <= t.threshold);
      if (targetSegIndex === -1) targetSegIndex = tiers.length - 1;
    } else {
      targetSegIndex = Math.min(tiers.length - 1, Math.floor(ratio * tiers.length));
      const segMinRatio = targetSegIndex / tiers.length;
      const segMaxRatio = (targetSegIndex + 1) / tiers.length;
      const segWidthRatio = segMaxRatio - segMinRatio;
      const fractionWithinSeg = segWidthRatio > 0 ? (ratio - segMinRatio) / segWidthRatio : 0;

      const minVal = targetSegIndex === 0 ? 0 : tiers[targetSegIndex - 1].threshold;
      const maxVal = tiers[targetSegIndex].threshold;
      targetUsage = minVal + fractionWithinSeg * (maxVal - minVal);
    }

    // Prevent entering a locked tier (tiers with index > activeTierIndex)
    if (targetSegIndex > activeTierIndex) {
      if (activeTierIndex < 0) {
        onUsageChange(0, currentTierId);
        return;
      }
      onUsageChange(tiers[activeTierIndex].threshold, tiers[activeTierIndex].id);
      return;
    }

    const newUsage = Math.round(targetUsage);
    onUsageChange(newUsage, tiers[activeTierIndex].id);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isEditing) return;
    const clickedSegIndex = getSegIndexFromClientX(e.clientX);
    // Ignore clicks in locked area (do not place slider there or start drag)
    if (clickedSegIndex > activeTierIndex) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateUsageFromPointer(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !isEditing) return;
    updateUsageFromPointer(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isEditing) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
    setIsDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isEditing || !onUsageChange || activeTierIndex < 0) return;

    const step = e.shiftKey ? 10 : 1;
    let newPct = percentage;

    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      newPct = Math.max(0, percentage - step);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      newPct = Math.min(100, percentage + step);
    } else if (e.key === 'Home') {
      e.preventDefault();
      newPct = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      newPct = 100;
    } else {
      return;
    }

    const newUsage = Math.round((newPct / 100) * maxThreshold);
    onUsageChange(newUsage, currentTierId);
  };

  return (
    <div className={`progress-bar-wrapper ${isCompact ? 'compact' : ''}`} title={independentPlans ? `Manual percentage tracking. ${isProportional ? planNote ?? '' : 'Plan segments are equally sized.'}` : undefined}>
      <div
        ref={trackRef}
        className={`segmented-bar-track ${isEditing ? 'editable' : ''} ${isCompact ? 'compact' : ''}`}
        tabIndex={isEditing ? 0 : -1}
        role={isEditing ? 'slider' : undefined}
        aria-valuenow={isEditing ? percentage : undefined}
        aria-valuemin={isEditing ? 0 : undefined}
        aria-valuemax={isEditing ? 100 : undefined}
        aria-label={isEditing ? 'Usage percentage' : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        style={{
          cursor: isEditing ? (isDragging ? 'grabbing' : 'grab') : 'default',
          touchAction: isEditing ? 'none' : 'auto',
        }}
      >
        {/* Fill Line */}
        <div
          className="progress-fill-line"
          style={{
            width: `${fillLinePct}%`,
            backgroundColor: fillColor,
            boxShadow: glowColor,
            transition: isDragging ? 'none' : 'width 0.2s ease, background-color 0.3s ease',
          }}
        />

        {/* Segment Blocks */}
        {tiers.map((tier, idx) => {
          const isFreeTier = !tier.isPaid || tier.id === 'free';
          const isLocked = activeTierIndex < 0 || (!isFreeTier && idx > activeTierIndex);
          const isCurrent = idx === activeTierIndex;
          const isUnlocked = !isLocked;
          const segWidthPct = getSegmentWidthPct(idx);

          return (
            <div
              key={tier.id}
              className={`segment-block ${isCurrent ? 'active-tier' : ''} ${
                isLocked ? 'locked' : 'unlocked'
              } ${hoveredIdx === idx ? 'hovered' : ''}`}
              style={{ 
                width: `${segWidthPct}%`,
                cursor: 'default'
              }}
              onMouseEnter={() => {
                if (!isLocked) setHoveredIdx(idx);
              }}
              onMouseLeave={() => setHoveredIdx(null)}
              title={independentPlans && isProportional
                ? `${tier.name}. ${planNote ?? ''}`
                : isLocked
                  ? `Locked: ${tier.name}`
                  : unit === 'credits'
                    ? `${tier.name} (${tier.threshold} credits)`
                    : tier.name
              }
            >
              {/* Unlocked Icon in Edit Mode for unlocked paid tiers (Free tiers cannot be locked/relocked) */}
              {isEditing && isUnlocked && !isFreeTier && (
                <div
                  className="segment-unlock-icon"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSelectTier) {
                      const prevTierId = idx > 0 ? tiers[idx - 1].id : 'none';
                      onSelectTier(prevTierId);
                    }
                  }}
                  title={`Click to relock ${tier.name} tier`}
                >
                  <Unlock size={13} />
                </div>
              )}

              {/* Locked Icon */}
              {isLocked && (
                <div
                  className="segment-lock-icon"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isEditing && onSelectTier) {
                      onSelectTier(tier.id);
                    }
                  }}
                  style={{
                    pointerEvents: isEditing ? 'auto' : 'none',
                    cursor: isEditing ? 'pointer' : 'default',
                  }}
                  title={isEditing ? `Click to unlock ${tier.name} tier` : `Locked tier`}
                >
                  <Lock size={14} />
                </div>
              )}
            </div>
          );
        })}

        {/* Slider Knob / Dot on actual bar during Edit Mode */}
        {isEditing && activeTierIndex >= 0 && (
          <div
            className={`bar-slider-dot ${isDragging ? 'dragging' : ''}`}
            style={{
              left: `${fillLinePct}%`,
              borderColor: fillColor,
              boxShadow: `0 0 14px ${fillColor}, 0 4px 12px rgba(0, 0, 0, 0.7)`,
              transition: isDragging ? 'none' : 'left 0.2s ease',
            }}
          >
            <div className="bar-slider-dot-core" style={{ backgroundColor: fillColor }} />
          </div>
        )}
      </div>

      {/* Tier Ticks Row */}
      <div className="tier-ticks-row">
        {tiers.map((tier, idx) => {
          const isFreeTier = !tier.isPaid || tier.id === 'free';
          const isLocked = activeTierIndex < 0 || (!isFreeTier && idx > activeTierIndex);
          const segWidthPct = getSegmentWidthPct(idx);
          return (
            <div
              key={tier.id}
              className={`tier-tick-item ${!isLocked ? 'active-tier' : 'locked-tick'} ${
                hoveredIdx === idx ? 'hovered' : ''
              }`}
              style={{
                width: `${segWidthPct}%`,
                flex: `0 0 ${segWidthPct}%`,
                cursor: 'default',
              }}
            >
              <span 
                ref={(el) => { spanRefs.current[idx] = el; }}
                style={{ 
                  opacity: hiddenSpans.has(idx) ? 0 : 1,
                  pointerEvents: hiddenSpans.has(idx) ? 'none' : 'auto',
                  transition: 'opacity 0.2s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                {tier.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};


