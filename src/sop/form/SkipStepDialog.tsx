import type React from 'react';
import { useEffect, useState } from 'react';
import { Button, Dialog, Textarea } from 'tdesign-react';

export const SKIP_REASON_MIN_LENGTH = 5;

export function countCharacters(value: string): number {
  return Array.from(value.trim()).length;
}

export function validateSkipReason(reason: string): string | null {
  const length = countCharacters(reason);
  if (length === 0) return '跳过原因为必填项';
  if (length < SKIP_REASON_MIN_LENGTH) return `跳过原因不少于 ${SKIP_REASON_MIN_LENGTH} 个字（当前 ${length} 个字）`;
  return null;
}

export interface SkipStepDialogProps {
  visible: boolean;
  stepName?: string;
  submitting?: boolean;
  initialReason?: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export function SkipStepDialog(props: SkipStepDialogProps): React.ReactElement {
  const { visible, stepName, submitting = false, initialReason = '', onCancel, onConfirm } = props;
  const [reason, setReason] = useState(initialReason);
  const [touched, setTouched] = useState(Boolean(initialReason));

  useEffect(() => {
    if (visible) {
      setReason(initialReason);
      setTouched(Boolean(initialReason));
    }
  }, [visible, initialReason]);

  const error = validateSkipReason(reason);
  const length = countCharacters(reason);
  const canConfirm = error === null && !submitting;

  const handleConfirm = (): void => {
    if (error !== null) {
      setTouched(true);
      return;
    }
    onConfirm(reason.trim());
  };

  const footer = (
    <div className="dialog-footer">
      <Button variant="outline" onClick={onCancel} disabled={submitting}>
        取消
      </Button>
      <Button
        theme="primary"
        disabled={!canConfirm}
        aria-disabled={!canConfirm}
        loading={submitting}
        onClick={handleConfirm}
        data-testid="skip-confirm"
      >
        确认跳过
      </Button>
    </div>
  );

  return (
    <Dialog
      visible={visible}
      header={`跳过步骤${stepName ? `：${stepName}` : ''}`}
      footer={footer}
      onClose={onCancel}
      onCancel={onCancel}
      closeOnOverlayClick={false}
      width={520}
    >
      <div className="dialog-body" data-testid="skip-dialog">
        <p className="dialog-hint">跳过原因会写入步骤流转日志，供后续复盘追溯。</p>
        <label className="dialog-label" htmlFor="skip-reason">
          跳过原因<span className="sop-field__required">*</span>
        </label>
        <Textarea
          id="skip-reason"
          value={reason}
          placeholder="请说明跳过原因，不少于 5 个字"
          autosize={{ minRows: 3, maxRows: 5 }}
          onChange={(next) => {
            setReason(String(next));
            setTouched(true);
          }}
          onBlur={() => setTouched(true)}
        />
        <div className="dialog-meta">
          {touched ? (
            <span />
          ) : (
            <span className={error ? 'dialog-error' : 'dialog-ok'} data-testid="skip-hint">
              {error ?? '原因长度符合要求'}
            </span>
          )}
          <span data-testid="skip-counter">
            {length} / {SKIP_REASON_MIN_LENGTH} 字
          </span>
        </div>
        {touched && error && (
          <p className="sop-field__error" role="alert" data-testid="skip-error">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
