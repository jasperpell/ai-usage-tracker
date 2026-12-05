import React, { useEffect, useId, useRef, useState } from 'react';
import { CalendarDays, Plus, Trash2, X } from 'lucide-react';
import { ToolLogo } from './ToolLogos';
import { Subscription, ToolUsageData } from '../types/usage';
import { getDaysRemaining, isSubscriptionActive, isValidEndDate } from '../utils/subscriptions';

const END_DATE_FORMAT = 'YYYY-MM-DD';
const INVALID_END_DATE_MESSAGE = `Enter a valid end date in ${END_DATE_FORMAT} format.`;

interface SubscriptionDateFieldProps {
  label: string;
  name?: string;
  value?: string;
  ariaLabel: string;
  removeLabel?: string;
  onCommit?: (value: string) => void;
  onRemove: () => void;
}

const SubscriptionDateField: React.FC<SubscriptionDateFieldProps> = ({
  label,
  name = 'endDate',
  value = '',
  ariaLabel,
  removeLabel = 'Remove end date',
  onCommit,
  onRemove,
}) => {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const [showError, setShowError] = useState(false);

  const validateTypedDate = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const invalid = input.value !== '' && !isValidEndDate(input.value);
    input.setCustomValidity(invalid ? INVALID_END_DATE_MESSAGE : '');
    if (!invalid || input.value.length >= END_DATE_FORMAT.length) setShowError(invalid);
  };

  const commitDate = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!onCommit || event.currentTarget.contains(event.relatedTarget)) return;
    const input = inputRef.current;
    if (!input) return;
    const draft = input.value;
    if (draft && !isValidEndDate(draft)) return;
    if (draft !== value) onCommit(draft);
  };

  const openDatePicker = () => {
    const input = inputRef.current;
    const picker = pickerRef.current;
    if (!input || !picker) return;
    picker.value = isValidEndDate(input.value) ? input.value : value;
    if (typeof picker.showPicker === 'function') picker.showPicker();
    else {
      picker.focus();
      picker.click();
    }
  };

  const selectDate = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = inputRef.current;
    const selectedDate = event.currentTarget.value;
    if (!input || (selectedDate && !isValidEndDate(selectedDate))) return;
    input.value = selectedDate;
    input.setCustomValidity('');
    setShowError(false);
    if (selectedDate !== value) onCommit?.(selectedDate);
  };

  return (
    <div className="subscription-date-field" onBlur={commitDate}>
      <label className="subscription-field-label" htmlFor={inputId}>{label}</label>
      <div className="subscription-date-input">
        <input
          ref={inputRef}
          id={inputId}
          name={name}
          type="text"
          defaultValue={value}
          placeholder={END_DATE_FORMAT}
          autoComplete="off"
          spellCheck={false}
          onChange={validateTypedDate}
          onInvalid={() => setShowError(true)}
          aria-label={ariaLabel}
          aria-invalid={showError || undefined}
          aria-describedby={showError ? errorId : undefined}
        />
        <input
          ref={pickerRef}
          type="date"
          className="subscription-native-date-picker"
          max="9999-12-31"
          tabIndex={-1}
          aria-hidden="true"
          onChange={selectDate}
        />
        <button type="button" className="subscription-date-picker-button" onClick={openDatePicker} aria-label={`Open ${ariaLabel}`}>
          <CalendarDays size={17} aria-hidden="true" />
        </button>
      </div>
      <button
        type="button"
        className="subscription-clear-end-date"
        onClick={onRemove}
        aria-label={removeLabel}
        title="Remove end date"
      >
        <X size={16} />
      </button>
      {showError && (
        <span id={errorId} className="subscription-date-error" role="alert">
          {INVALID_END_DATE_MESSAGE}
        </span>
      )}
    </div>
  );
};

interface SubscriptionManagerProps {
  tools: ToolUsageData[];
  subscriptions: Subscription[];
  today: string;
  isEditing: boolean;
  editFormId: string;
  onFinishEditing: () => void;
  onSave: (subscription: Subscription) => void;
  onRemove: (serviceId: string) => void;
}

export const SubscriptionManager: React.FC<SubscriptionManagerProps> = ({
  tools,
  subscriptions,
  today,
  isEditing,
  editFormId,
  onFinishEditing,
  onSave,
  onRemove,
}) => {
  const [serviceId, setServiceId] = useState('');
  const [tierId, setTierId] = useState('');
  const [showNewEndDate, setShowNewEndDate] = useState(false);
  const [endDateEditors, setEndDateEditors] = useState<Set<string>>(() => new Set());
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isAddClosing, setIsAddClosing] = useState(false);
  const addMenuRef = useRef<HTMLDivElement>(null);

  const subscribedServiceIds = new Set(subscriptions.map((subscription) => subscription.serviceId));
  const toolOrder = new Map(tools.map((tool, index) => [tool.id, index]));
  const orderedSubscriptions = [...subscriptions].sort(
    (a, b) => (toolOrder.get(a.serviceId) ?? Number.MAX_SAFE_INTEGER)
      - (toolOrder.get(b.serviceId) ?? Number.MAX_SAFE_INTEGER),
  );
  const availableTools = tools.filter(
    (tool) => !subscribedServiceIds.has(tool.id) && tool.tiers.some((tier) => tier.isPaid),
  );
  const selectedTool = availableTools.find((tool) => tool.id === serviceId) ?? availableTools[0];
  const availableTiers = selectedTool?.tiers.filter((tier) => tier.isPaid) ?? [];
  const selectedTierId = availableTiers.some((tier) => tier.id === tierId)
    ? tierId
    : availableTiers[0]?.id ?? '';

  const resetForm = () => {
    setServiceId('');
    setTierId('');
    setShowNewEndDate(false);
  };

  const closeAddMenu = () => {
    if (isAddClosing) return;
    resetForm();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsAddOpen(false);
      return;
    }
    setIsAddClosing(true);
  };

  const handleAdd = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedTool || !selectedTierId) return;
    const endDate = new FormData(event.currentTarget).get('endDate');
    if (endDate && !isValidEndDate(endDate)) return;
    onSave({
      serviceId: selectedTool.id,
      tierId: selectedTierId,
      ...(endDate ? { endDate } : {}),
    });
    closeAddMenu();
  };

  const handleFinishEditing = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = event.currentTarget.elements;
    const changes: Subscription[] = [];

    for (const subscription of subscriptions) {
      const field = fields.namedItem(subscription.serviceId);
      if (!(field instanceof HTMLInputElement)) continue;
      const draft = field.value;
      if (draft && !isValidEndDate(draft)) {
        field.setCustomValidity(INVALID_END_DATE_MESSAGE);
        field.reportValidity();
        return;
      }

      const savedDate = isValidEndDate(subscription.endDate) ? subscription.endDate : '';
      if (draft !== savedDate) changes.push({ ...subscription, endDate: draft || undefined });
    }

    changes.forEach(onSave);
    onFinishEditing();
  };

  const handleCancel = () => {
    closeAddMenu();
  };

  useEffect(() => {
    if (isEditing) return;
    setEndDateEditors((prev) => prev.size > 0 ? new Set() : prev);
  }, [isEditing]);

  const toggleEndDateEditor = (id: string, open: boolean) => {
    setEndDateEditors((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const removeEndDate = (subscription: Subscription) => {
    onSave({ ...subscription, endDate: undefined });
    toggleEndDateEditor(subscription.serviceId, false);
  };

  const removeSubscription = (serviceId: string) => {
    onRemove(serviceId);
    toggleEndDateEditor(serviceId, false);
  };

  useEffect(() => {
    if (!isAddOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!isAddClosing && event.target instanceof Node && !addMenuRef.current?.contains(event.target)) handleCancel();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isAddClosing && event.key === 'Escape') handleCancel();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAddOpen, isAddClosing]);

  return (
    <section className="subscription-section" aria-labelledby="subscription-heading">
      <div className="subscription-section-header">
        <div className="subscription-heading-group">
          <h1 id="subscription-heading" className="page-section-heading">Subscriptions</h1>
          <span className="subscription-count" aria-label={`${subscriptions.length} subscriptions`}>
            {subscriptions.length}
          </span>
        </div>
        {availableTools.length > 0 && (
          <div className="subscription-add-anchor" ref={addMenuRef}>
            <button
              type="button"
              className="subscription-add"
              onClick={() => setIsAddOpen(true)}
              title="Add subscription"
              aria-haspopup="dialog"
              aria-expanded={isAddOpen}
            >
              <Plus size={17} />
              <span>Add</span>
            </button>
            {isAddOpen && (
              <div
                className={`subscription-add-menu${isAddClosing ? ' is-closing' : ''}`}
                role="dialog"
                aria-labelledby="subscription-add-menu-heading"
                aria-hidden={isAddClosing}
                onAnimationEnd={(event) => {
                  if (isAddClosing && event.target === event.currentTarget) {
                    setIsAddOpen(false);
                    setIsAddClosing(false);
                  }
                }}
              >
                <form className="subscription-add-menu-form" onSubmit={handleAdd}>
                  <div className="subscription-add-menu-header">
                    <h2 id="subscription-add-menu-heading">Add subscription</h2>
                  </div>
                  <div className="subscription-add-menu-fields">
                    <label>
                      <span className="subscription-field-label">Service</span>
                      <select
                        value={selectedTool?.id ?? ''}
                        onChange={(event) => {
                          setServiceId(event.target.value);
                          setTierId('');
                        }}
                        aria-label="Subscription service"
                        required
                      >
                        {availableTools.map((tool) => (
                          <option key={tool.id} value={tool.id}>{tool.name}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="subscription-field-label">Tier</span>
                      <select
                        value={selectedTierId}
                        onChange={(event) => setTierId(event.target.value)}
                        aria-label="Subscription tier"
                        required
                        disabled={!selectedTool}
                      >
                        {availableTiers.map((tier) => (
                          <option key={tier.id} value={tier.id}>{tier.name}</option>
                        ))}
                      </select>
                    </label>
                    {showNewEndDate ? (
                      <SubscriptionDateField
                        label="Ends on"
                        ariaLabel="Subscription end date"
                        onRemove={() => setShowNewEndDate(false)}
                      />
                    ) : (
                      <button
                        type="button"
                        className="subscription-add-end-date"
                        onClick={() => setShowNewEndDate(true)}
                      >
                        <Plus size={15} />
                        <span>Add end date</span>
                      </button>
                    )}
                  </div>
                  <footer className="subscription-add-menu-footer">
                    <button type="button" className="subscription-cancel" onClick={handleCancel}>Cancel</button>
                    <button type="submit" className="subscription-add" disabled={!selectedTool}>
                      <Plus size={17} />
                      <span>Add</span>
                    </button>
                  </footer>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {(subscriptions.length > 0 || isEditing) && (
        <form
          id={editFormId}
          className={subscriptions.length > 0 ? 'subscription-list' : undefined}
          hidden={subscriptions.length === 0}
          onSubmit={handleFinishEditing}
        >
          {orderedSubscriptions.map((subscription) => {
            const tool = tools.find((item) => item.id === subscription.serviceId);
            if (!tool) return null;
            const { endDate } = subscription;
            const hasEndDate = endDate !== undefined;
            const validEndDate = isValidEndDate(endDate) ? endDate : undefined;
            const active = isSubscriptionActive(subscription, today);
            const status = active ? 'Active' : hasEndDate && !validEndDate ? 'Invalid end date' : 'Expired';
            const tierName = tool.tiers.find((tier) => tier.id === subscription.tierId)?.name ?? 'Unknown tier';
            const daysRemaining = active && validEndDate ? getDaysRemaining(validEndDate, today) : null;

            return (
              <div
                className={`subscription-row ${isEditing ? 'is-editing' : ''}`}
                key={subscription.serviceId}
              >
                <div className="subscription-row-title">
                  <span
                    className="subscription-row-logo"
                    style={{ color: tool.brandColor }}
                    aria-hidden="true"
                  >
                    <ToolLogo type={tool.logoType} />
                  </span>
                  <strong>{tool.name}</strong>
                  <span className={`subscription-status ${active ? 'active' : 'expired'}`}>
                    {status}
                  </span>
                </div>
                {isEditing ? (
                  <div className="subscription-row-controls">
                    <label>
                      <span className="subscription-field-label">Tier</span>
                      <select
                        value={subscription.tierId}
                        onChange={(event) => onSave({ ...subscription, tierId: event.target.value })}
                        aria-label={`${tool.name} subscription tier`}
                      >
                        {tool.tiers.filter((tier) => tier.isPaid).map((tier) => (
                          <option key={tier.id} value={tier.id}>{tier.name}</option>
                        ))}
                      </select>
                    </label>
                    <div className="subscription-end-date-control">
                      {hasEndDate || endDateEditors.has(subscription.serviceId) ? (
                        <SubscriptionDateField
                          label="Ends on"
                          name={subscription.serviceId}
                          value={validEndDate}
                          ariaLabel={`${tool.name} subscription end date`}
                          removeLabel={`Remove ${tool.name} end date`}
                          onCommit={(value) => onSave({
                            ...subscription,
                            endDate: value || undefined,
                          })}
                          onRemove={() => removeEndDate(subscription)}
                        />
                      ) : (
                        <button
                          type="button"
                          className="subscription-add-end-date"
                          onClick={() => toggleEndDateEditor(subscription.serviceId, true)}
                        >
                          <Plus size={15} />
                          <span>Add end date</span>
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      className="subscription-remove"
                      onClick={() => removeSubscription(subscription.serviceId)}
                      aria-label={`Remove ${tool.name} subscription`}
                      title={`Remove ${tool.name} subscription`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ) : (
                  <div className="subscription-row-details">
                    <div>
                      <span className="subscription-field-label">Tier</span>
                      <strong>{tierName}</strong>
                    </div>
                    {hasEndDate ? (
                      <div>
                        <span className="subscription-field-label">Ends on</span>
                        <strong>{(typeof endDate === 'string' && endDate) || '—'}</strong>
                      </div>
                    ) : (
                      <div aria-hidden="true" />
                    )}
                  </div>
                )}
                {daysRemaining !== null && (
                  <span className="subscription-countdown">
                    {daysRemaining === 0 ? 'Ends today' : `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} left`}
                  </span>
                )}
                <span
                  className="subscription-theme-underline"
                  style={{ backgroundColor: tool.brandColor }}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </form>
      )}

    </section>
  );
};
