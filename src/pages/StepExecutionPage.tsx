import type React from 'react';
import { useState } from 'react';
import { Alert, Button, Tag } from 'tdesign-react';
import { StepOutputForm } from '../sop/form/StepOutputForm';
import { SkipStepDialog } from '../sop/form/SkipStepDialog';
import { BlockStepDialog } from '../sop/form/BlockStepDialog';
import { BlockedBanner } from '../sop/form/BlockedBanner';
import type { FieldErrors, FieldValue, FormValues } from '../sop/form/types';
import type { BlockedState } from '../api/types';
import { mockApi } from '../api/mock/mockApi';
import { BLOCKED_DEMO, DEMO_VALUES, STEP_SCHEMA } from '../api/mock/fixtures';

export type ExecutionScene = 'default' | 'error' | 'skip' | 'block' | 'blocked' | 'relation';

export interface StepExecutionPageProps {
  /** Demo-only entry states used by the screenshot script and tests. */
  scene?: ExecutionScene;
}

interface StatusMessage {
  theme: 'success' | 'warning' | 'error' | 'info';
  text: string;
}

const DEMO_ERRORS: FieldErrors = {
  customer_name: '该客户在本步骤已有提交记录，请勿重复提交',
};

export function StepExecutionPage({ scene = 'default' }: StepExecutionPageProps): React.ReactElement {
  const [values, setValues] = useState<FormValues>(() => {
    const initial = { ...(DEMO_VALUES as unknown as FormValues) };
    if (scene === 'relation') initial.related_company = null;
    return initial;
  });
  const [errors, setErrors] = useState<FieldErrors>(() => (scene === 'error' ? { ...DEMO_ERRORS } : {}));
  const [submitting, setSubmitting] = useState(false);
  const [skipOpen, setSkipOpen] = useState(scene === 'skip');
  const [blockOpen, setBlockOpen] = useState(scene === 'block');
  const [blocked, setBlocked] = useState<BlockedState | null>(() =>
    scene === 'blocked' ? { ...BLOCKED_DEMO } : null,
  );
  const [resolving, setResolving] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(() =>
    scene === 'error' ? { theme: 'error', text: '提交未通过服务端校验，请按字段提示修正' } : null,
  );

  const handleChange = (key: string, value: FieldValue): void => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const handleComplete = async (): Promise<void> => {
    setSubmitting(true);
    try {
      const result = await mockApi.submitStep(STEP_SCHEMA.stepId, values);
      if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
        setErrors(result.fieldErrors);
        setStatus({ theme: 'error', text: result.message });
        return;
      }
      setErrors({});
      setStatus({ theme: 'success', text: result.message });
    } catch (error: unknown) {
      setStatus({ theme: 'error', text: error instanceof Error ? error.message : String(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkip = async (reason: string): Promise<void> => {
    const result = await mockApi.skipStep(STEP_SCHEMA.stepId, reason);
    setSkipOpen(false);
    setStatus({ theme: result.ok ? 'warning' : 'error', text: result.message });
  };

  const handleBlock = async (payload: { reason: string; expectedResolveDate: string }): Promise<void> => {
    const result = await mockApi.blockStep(
      STEP_SCHEMA.stepId,
      payload.reason,
      payload.expectedResolveDate,
    );
    if (result.blocked) {
      setBlocked(result.blocked);
      setBlockOpen(false);
      setStatus({ theme: 'warning', text: result.message });
      return;
    }
    setStatus({ theme: 'error', text: result.message });
  };

  const handleResolve = async (): Promise<void> => {
    setResolving(true);
    try {
      const result = await mockApi.resolveBlock(STEP_SCHEMA.stepId);
      if (result.ok) setBlocked(null);
      setStatus({ theme: result.ok ? 'success' : 'error', text: result.message });
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <p className="page__eyebrow">SOP 工作台 · 步骤执行</p>
          <h1 className="page__title">客户回访 · 输出填写</h1>
          <p className="page__meta">
            步骤 {STEP_SCHEMA.stepId} · 负责岗位：会员运营 · 字段 {STEP_SCHEMA.fields.length} 个
          </p>
        </div>
        <Tag theme={blocked ? 'warning' : 'success'} variant="light" size="large">
          {blocked ? '受阻' : '进行中'}
        </Tag>
      </header>

      {status && (
        <div className="page__status">
          <Alert theme={status.theme} message={status.text} />
        </div>
      )}

      {blocked && <BlockedBanner blocked={blocked} resolving={resolving} onResolve={handleResolve} />}

      <StepOutputForm
        schema={STEP_SCHEMA}
        values={values}
        errors={errors}
        onChange={handleChange}
        disabled={Boolean(blocked)}
        autoOpenRelationKey={scene === 'relation' ? 'related_company' : undefined}
      />

      <footer className="page__actions">
        <Button
          theme="primary"
          loading={submitting}
          disabled={Boolean(blocked) || submitting}
          aria-disabled={Boolean(blocked) || submitting}
          onClick={handleComplete}
          data-testid="complete-button"
        >
          完成
        </Button>
        <Button
          variant="outline"
          disabled={Boolean(blocked) || submitting}
          aria-disabled={Boolean(blocked) || submitting}
          onClick={() => setSkipOpen(true)}
          data-testid="skip-button"
        >
          跳过
        </Button>
        <Button
          variant="outline"
          disabled={Boolean(blocked) || submitting}
          aria-disabled={Boolean(blocked) || submitting}
          onClick={() => setBlockOpen(true)}
          data-testid="block-button"
        >
          标记受阻
        </Button>
        <span className="page__hint">完成后输出进入下一节点；受阻会暂停流程流转。</span>
      </footer>

      <SkipStepDialog
        visible={skipOpen}
        stepName={STEP_SCHEMA.stepName}
        initialReason={scene === 'skip' ? '客户改期' : ''}
        onCancel={() => setSkipOpen(false)}
        onConfirm={handleSkip}
      />
      <BlockStepDialog
        visible={blockOpen}
        stepName={STEP_SCHEMA.stepName}
        initialReason={scene === 'block' ? '客户场地排期尚未确认，等待对方内部审批' : ''}
        onCancel={() => setBlockOpen(false)}
        onConfirm={handleBlock}
      />
    </div>
  );
}
