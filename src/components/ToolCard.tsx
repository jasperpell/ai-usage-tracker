import React, { useState, useRef, useEffect } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Check, Pencil, RotateCcw } from 'lucide-react';
import { ToolUsageData } from '../types/usage';
import { SegmentedProgressBar } from './SegmentedProgressBar';
import { ToolLogo } from './ToolLogos';

const relativeUpdateTime = (updatedAt: number | undefined, now: number) => {
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) return '';
  const seconds = Math.floor(Math.max(0, now - updatedAt) / 1_000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

interface ToolCardProps {
  tool: ToolUsageData;
  isEditing: boolean;
  isProportional?: boolean;
  isCompact?: boolean;
  onUpdateTool: (updatedTool: ToolUsageData) => void;
  isOverlay?: boolean;
}

export const ToolCard: React.FC<ToolCardProps> = ({
  tool,
  isEditing,
  isProportional = true,
  isCompact = false,
  onUpdateTool,
  isOverlay = false,
}) => {
  const [now, setNow] = useState(Date.now);
  const updateLabel = relativeUpdateTime(tool.updatedAt, now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tool.id, disabled: isOverlay });

  const cssTransitions = 'border-color 0.25s ease, background-color 0.25s ease, box-shadow 0.25s ease, opacity 0.25s ease, filter 0.25s ease';
  const combinedTransition = isDragging 
    ? cssTransitions 
    : (transition ? `${transition}, ${cssTransitions}` : cssTransitions);

  const hasNoPlan = tool.currentTierId === 'none';

  const style = {
    ...(isOverlay ? {} : {
      transform: CSS.Transform.toString(transform),
      transition: combinedTransition,
    }),
    ['--brand-color' as any]: hasNoPlan ? '#9ca3af' : tool.brandColor,
  };

  const isHidden = !!tool.isHidden;

  const handleToggleHide = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateTool({
      ...tool,
      isHidden: !isHidden,
    });
  };

  // Find active tier object
  const currentTier = tool.tiers.find((t) => t.id === tool.currentTierId) || tool.tiers[0];
  const maxThreshold = currentTier.threshold;
  const percentage = Math.min(100, Math.round((tool.currentUsage / maxThreshold) * 100));

  const [isEditingPct, setIsEditingPct] = useState(false);
  const [pctInputVal, setPctInputVal] = useState(String(percentage));
  const [isHoveredPct, setIsHoveredPct] = useState(false);
  const initialUsageRef = useRef<number>(tool.currentUsage);

  const [resetPercentage, setResetPercentage] = useState<number | null>(null);
  const resetFrameRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (resetFrameRef.current !== null) cancelAnimationFrame(resetFrameRef.current);
  }, []);

  const handleResetUsage = () => {
    if (resetFrameRef.current !== null) cancelAnimationFrame(resetFrameRef.current);
    setIsEditingPct(false);
    onUpdateTool({ ...tool, currentUsage: 0 });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setResetPercentage(null);
      return;
    }
    const start = performance.now();
    setResetPercentage(percentage);
    const animate = (time: number) => {
      const progress = Math.min((time - start) / 350, 1);
      setResetPercentage(progress < 1 ? Math.round(percentage * (1 - progress)) : null);
      resetFrameRef.current = progress < 1 ? requestAnimationFrame(animate) : null;
    };
    resetFrameRef.current = requestAnimationFrame(animate);
  };

  const handleStartEditPct = (e: React.MouseEvent) => {
    e.stopPropagation();
    initialUsageRef.current = tool.currentUsage;
    setIsEditingPct(true);
    setPctInputVal('');
  };

  const handlePctChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const cleaned = rawVal.replace(/[^0-9]/g, '');
    let normalized = cleaned;
    if (cleaned !== '') {
      const val = parseInt(cleaned, 10);
      if (!isNaN(val)) {
        if (val > 100) {
          normalized = '100';
        }
        const clampedPct = Math.max(0, Math.min(100, val));
        const newUsage = Math.round((clampedPct / 100) * maxThreshold);
        handleUsageChange(newUsage);
      }
    } else {
      handleUsageChange(0);
    }
    setPctInputVal(normalized);
  };

  const handleSavePct = () => {
    setIsEditingPct(false);
    const cleaned = pctInputVal.replace(/[^0-9]/g, '');
    if (cleaned === '') {
      handleUsageChange(initialUsageRef.current);
      return;
    }
    const val = parseInt(cleaned, 10);
    if (!isNaN(val)) {
      const clampedPct = Math.max(0, Math.min(100, val));
      const newUsage = Math.round((clampedPct / 100) * maxThreshold);
      handleUsageChange(newUsage);
    }
  };

  const handlePctKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSavePct();
    } else if (e.key === 'Escape') {
      setIsEditingPct(false);
      handleUsageChange(initialUsageRef.current);
    }
  };

  const handlePctBlur = () => {
    handleSavePct();
  };

  // Determine status class
  let statusClass = 'normal';
  if (percentage >= 95) statusClass = 'alert';
  else if (percentage >= 80) statusClass = 'warning';

  const handleTierSelect = (tierId: string) => {
    const hasFreeTier = tool.tiers.some((t) => !t.isPaid || t.id === 'free');
    let targetTierId = tierId;
    if (tierId === 'none' && hasFreeTier) {
      const freeTier = tool.tiers.find((t) => !t.isPaid || t.id === 'free') || tool.tiers[0];
      targetTierId = freeTier.id;
    }

    const selectedTier = tool.tiers.find((t) => t.id === targetTierId);
    const newMaxThreshold = selectedTier ? selectedTier.threshold : 0;
    const newUsage = Math.min(tool.currentUsage, newMaxThreshold);
    onUpdateTool({
      ...tool,
      currentTierId: targetTierId,
      currentUsage: newUsage,
      isPaidTier: selectedTier ? selectedTier.isPaid : tool.isPaidTier,
    });
  };

  const handleUsageChange = (newUsage: number, newTierId?: string) => {
    if (resetFrameRef.current !== null) cancelAnimationFrame(resetFrameRef.current);
    resetFrameRef.current = null;
    setResetPercentage(null);
    const targetTierId = newTierId || tool.currentTierId;
    const selectedTier = tool.tiers.find((t) => t.id === targetTierId);
    onUpdateTool({
      ...tool,
      currentTierId: targetTierId,
      currentUsage: newUsage,
      isPaidTier: selectedTier ? selectedTier.isPaid : tool.isPaidTier,
    });
  };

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

  const badgeColor = hasNoPlan ? '#4b5563' : getSmoothColor(percentage, tool.brandColor);

  // Determine auto text/icon color for contrast against background
  const getContrastColor = (colorHex: string) => {
    const cleanHex = colorHex.replace('#', '');
    if (cleanHex.length !== 6) return '#ffffff';
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq >= 128 ? '#0b0d14' : '#ffffff';
  };

  const textColor = getContrastColor(badgeColor);
  const checkmarkColor = getContrastColor(tool.brandColor);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`tool-card ${isEditing ? 'editing' : ''} ${isHidden ? 'hidden-agent' : ''} ${
        isCompact ? 'compact' : ''
      } ${isDragging ? 'dragging' : ''} ${isOverlay ? 'drag-overlay' : ''}`}
    >
      {/* Grabbable Tab sliding in from the left */}
      <div
        className={`card-drag-tab ${isEditing ? 'visible' : ''}`}
        {...(isOverlay ? {} : attributes)}
        {...(isOverlay ? {} : listeners)}
        title="Drag to reorder"
        aria-label="Drag to reorder tool"
      >
        <GripVertical size={18} className="drag-tab-icon" />
      </div>

      {/* Main Agent Card Body Content */}
      <div className="tool-card-body">
        {/* Tool Header */}
        <div className="tool-header">
          <div className="tool-left">
            {isEditing ? (
              <button
                type="button"
                role="checkbox"
                aria-checked={!isHidden}
                onClick={handleToggleHide}
                className={`tool-logo-box checkbox-mode ${isHidden ? 'unchecked' : 'checked'}`}
                style={
                  !isHidden
                    ? {
                        backgroundColor: tool.brandColor,
                        color: checkmarkColor,
                        border: `2px solid ${tool.brandColor}`,
                        boxShadow: `0 0 12px ${tool.brandColor}60`,
                      }
                    : {
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '2px dashed rgba(255, 255, 255, 0.25)',
                        color: 'rgba(255, 255, 255, 0.3)',
                      }
                }
                title={isHidden ? `Unhide ${tool.name}` : `Hide ${tool.name}`}
                aria-label={isHidden ? `Unhide ${tool.name}` : `Hide ${tool.name}`}
              >
                {!isHidden && <Check size={22} strokeWidth={3} />}
              </button>
            ) : (
              <div
                className="tool-logo-box"
                style={{
                  color: tool.brandColor,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ToolLogo type={tool.logoType} />
              </div>
            )}

            <div className="tool-meta">
              <div className="tool-name-row">
                <span className="tool-name">{tool.name}</span>
                {updateLabel && (
                  <span className="tool-updated">{updateLabel}</span>
                )}
              </div>
            </div>
          </div>

          <div className="tool-right-stats">
            {tool.currentUsage > 0 && (
              <button
                type="button"
                className="usage-reset-button"
                title={`Reset ${tool.name} usage`}
                aria-label={`Reset ${tool.name} usage to 0`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleResetUsage}
              >
                <RotateCcw size={15} />
                <span className="usage-reset-label">Reset</span>
              </button>
            )}
            <div
              className={`usage-percentage ${statusClass}`}
              onClick={!isEditingPct && !hasNoPlan ? handleStartEditPct : undefined}
              onMouseEnter={() => setIsHoveredPct(true)}
              onMouseLeave={() => setIsHoveredPct(false)}
              title={!isEditingPct && !hasNoPlan ? "Click to edit percentage" : undefined}
              style={{
                fontSize: isCompact ? '0.78rem' : '0.85rem',
                padding: isCompact ? '0.2rem 0.5rem' : '0.25rem 0.65rem',
                borderRadius: '0.5rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                color: hasNoPlan ? '#0b0d14' : (isEditingPct ? '#ffffff' : (isHoveredPct ? badgeColor : textColor)),
                backgroundColor: hasNoPlan ? '#9ca3af' : (isEditingPct ? 'rgba(0, 0, 0, 0.45)' : (isHoveredPct ? 'transparent' : badgeColor)),
                border: hasNoPlan ? '1px solid #9ca3af' : (isEditingPct ? '1px solid rgba(255, 255, 255, 0.6)' : `1px solid ${badgeColor}`),
                boxShadow: hasNoPlan ? 'none' : (isEditingPct 
                  ? '0 0 12px rgba(255, 255, 255, 0.2)' 
                  : (isHoveredPct ? `0 4px 12px ${badgeColor}20` : `0 2px 8px ${badgeColor}30`)),
                transform: isHoveredPct && !isEditingPct && !hasNoPlan ? 'translateY(-1px)' : 'none',
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                ['--pulse-glow-color' as any]: badgeColor,
                cursor: hasNoPlan ? 'default' : 'pointer',
              }}
            >
              {/* Animated Pencil Icon Container */}
              <div
                style={{
                  width: isHoveredPct && !isEditingPct && !hasNoPlan ? '13px' : '0px',
                  opacity: isHoveredPct && !isEditingPct && !hasNoPlan ? 1 : 0,
                  overflow: 'hidden',
                  transition: 'width 0.2s ease, opacity 0.2s ease, margin-right 0.2s ease',
                  display: 'inline-flex',
                  alignItems: 'center',
                  marginRight: isHoveredPct && !isEditingPct && !hasNoPlan ? '0.25rem' : '0rem',
                }}
              >
                <Pencil size={13} style={{ flexShrink: 0 }} />
              </div>

              {isEditingPct && !hasNoPlan ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.1rem' }} onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={pctInputVal}
                    onChange={handlePctChange}
                    onBlur={handlePctBlur}
                    onKeyDown={handlePctKeyDown}
                    autoFocus
                    placeholder="0"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'inherit',
                      width: `${Math.max(0.8, pctInputVal.length * 0.55)}rem`,
                      fontFamily: 'inherit',
                      fontSize: 'inherit',
                      fontWeight: 'inherit',
                      textAlign: 'right',
                      outline: 'none',
                      padding: 0,
                      margin: 0,
                    }}
                  />
                  <span>% Used</span>
                </div>
              ) : (
                <span>{hasNoPlan ? 'No Plan' : `${resetPercentage ?? percentage}% Used`}</span>
              )}
            </div>
          </div>
        </div>

        {/* Segmented Progress Bar with Draggable Slider Dot */}
        <SegmentedProgressBar
          tiers={tool.tiers}
          currentTierId={tool.currentTierId}
          currentUsage={tool.currentUsage}
          brandColor={tool.brandColor}
          isEditing={isEditing}
          isProportional={isProportional}
          isCompact={isCompact}
          unit={tool.unit}
          independentPlans={tool.trackingMode === 'percentage'}
          planNote={tool.planNote}
          onUsageChange={handleUsageChange}
          onSelectTier={handleTierSelect}
        />
      </div>
    </div>
  );
};
