import type React from 'react';
import { useEffect, useState } from 'react';
import { Button, DatePicker, Dialog, Textarea } from 'tdesign-react';

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function daysFromNow(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  return toIsoDate(target);
}

export function validateBlockDraft(reason: string, expectedResolveDate: string): {
  reason?: string;
  expectedResolveDate?: string;
} {
  const errors: { reason?: string; expectedResolveDate?: string } = {};
  if (!reason.trim()) errors.reason = '受阻原因为必填项';
  if (!expectedResolveDate) errors.expectedResolveDate = '预计解除日期为必填项';
  return errors;
}

export interface BlockStepDialogProps {
  visible: boolean;
  stepName?: string;
  submitting?: boolean;
  /** Demo entry value used by the screenshot scenes. */
  initialReason?: string;
  onCancel: () => void;
  onConfirm: (payload: { reason: string; expectedResolveDate: string }) => void;
}

export function BlockStepDialog(props: BlockStepDialogProps): React.ReactElement {
  const { visible, stepName, submitting = false, initialReason = '', onCancel, onConfirm } = props;
  const [reason, setReason] = useState(initialReason);
  const [expectedResolveDate, setExpectedResolveDate] = useState('');
  const [touched, setTouched] = useState(Boolean(initialReason));

  useEffect(() => {
    if (visible) {
      setReason(initialReason);
      setExpectedResolveDate('');
      setTouched(Boolean(initialReason));
    }
  }, [visible, initialReason]);

  const errors = validateBlockDraft(reason, expectedResolveDate);
  const hasErrors = Object.keys(errors).length > 0;
  const canConfirm = !hasErrors && !submitting;

  const handleConfirm = (): void => {
    if (hasErrors) {
      setTouched(true);
      return;
    }
    onConfirm({ reason: reason.trim(), expectedResolveDate });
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
        data-testid="block-confirm"
      >
        确认受阻
      </Button>
    </div>
  );

  return (
    <Dialog
      visible={visible}
      header={`标记受阻${stepName ? `：${stepName}` : ''}`}
      footer={footer}
      onClose={onCancel}
      onCancel={onCancel}
      closeOnOverlayClick={false}
      width={560}
    >
      <div className="dialog-body" data-testid="block-dialog">
        <p className="dialog-hint">受阻后步骤会暂停流转，解除受阻前不能提交完成。</p>
        <label className="dialog-label" htmlFor="block-reason">
          受阻原因<span className="sop-field__required">*</span>
        </label>
        <Textarea
          id="block-reason"
          value={reason}
          placeholder="例如：客户场地排期未确认，等待内部审批"
          autosize={{ minRows: 3, maxRows: 5 }}
          onChange={(next) => {
            setReason(String(next));
            setTouched(true);
          }}
          onBlur={() => setTouched(true)}
        />
        <label className="dialog-label" htmlFor="block-date">
          预计解除日期<span className="sop-field__required">*</span>
        </label>
        <div className="dialog-date-row">
          <DatePicker
            value={expectedResolveDate}
            placeholder="选择预计解除日期"
            format="YYYY-MM-DD"
            onChange={(next) => setExpectedResolveDate(next ? String(next) : '')}
          />
          <Button size="small" variant="text" onClick={() => setExpectedResolveDate(daysFromNow(3))}>
            3 天后
          </Button>
          <Button
            size="small"
            variant="text"
            data-testid="quick-date-7"
            onClick={() => setExpectedResolveDate(daysFromNow(7))}
          >
            7 天后
          </Button>
          <Button size="small" variant="text" onClick={() => setExpectedResolveDate(daysFromNow(14))}>
            14 天后
          </Button>
        </div>
        {touched && (
          <div className="dialog-errors">
            {errors.reason && (
              <p className="sop-field__error" role="alert" data-testid="block-error-reason">
                {errors.reason}
              </p>
            )}
            {errors.expectedResolveDate && (
              <p className="sop-field__error" role="alert" data-testid="block-error-date">
                {errors.expectedResolveDate}
              </p>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
