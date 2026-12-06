import type {
  BlockStepResult,
  ResolveBlockResult,
  SkipStepResult,
  SopApi,
  SubmitStepResult,
} from '../types';
import type {
  AttachmentItem,
  DictOption,
  FieldErrors,
  FormValues,
  RelationItem,
  StepSchema,
} from '../../sop/form/types';
import { COMPANIES, DICTS, STEP_SCHEMA } from './fixtures';

/**
 * In-memory mock of the SOP service, used while the real endpoints are not wired.
 * Swap the exported object for an HTTP client with the same SopApi interface.
 */
let latencyMs = 60;

export function setMockLatency(ms: number): void {
  latencyMs = ms;
}

export function getMockLatency(): number {
  return latencyMs;
}

function wait(): Promise<void> {
  if (latencyMs <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    setTimeout(resolve, latencyMs);
  });
}

function textLength(value: string): number {
  return Array.from(value.trim()).length;
}

function isBlank(value: FormValues[string]): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Server-side rules that produce field-level errors for the submit response. */
function validateStep(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  for (const field of STEP_SCHEMA.fields) {
    if (field.required && field.type !== 'switch' && isBlank(values[field.key])) {
      errors[field.key] = `${field.label}为必填项`;
    }
  }

  const customerName = String(values.customer_name ?? '').trim();
  if (customerName === '星野科技（示例）') {
    errors.customer_name = '该客户在本步骤已有提交记录，请勿重复提交';
  }

  const amount = values.deal_amount_cents;
  if (!errors.deal_amount_cents && amount !== null && amount !== undefined && amount !== '') {
    const numeric = Number(amount);
    if (!Number.isInteger(numeric) || numeric < 0 || numeric > 9999999) {
      errors.deal_amount_cents = '成交金额需为 0 至 9999999 的整数（单位：分）';
    }
  }

  const nextDate = String(values.next_follow_up_date ?? '');
  if (!errors.next_follow_up_date && nextDate && nextDate.slice(0, 10) < todayIso()) {
    errors.next_follow_up_date = '下次跟进日期不能早于今天';
  }

  return errors;
}

export const mockApi: SopApi = {
  async fetchDict(code: string): Promise<DictOption[]> {
    await wait();
    const options = DICTS[code];
    if (!options) throw new Error(`字典不存在: ${code}`);
    return options.map((option) => ({ ...option }));
  },

  async fetchStepSchema(stepId: string): Promise<StepSchema> {
    await wait();
    if (stepId !== STEP_SCHEMA.stepId) throw new Error(`SOP 步骤不存在: ${stepId}`);
    return { ...STEP_SCHEMA, fields: STEP_SCHEMA.fields.map((field) => ({ ...field })) };
  },

  async searchRelations(_objectType: string, keyword: string): Promise<RelationItem[]> {
    await wait();
    const term = keyword.trim();
    // Empty keyword behaves like the real endpoint: return the first page so the
    // combobox has candidates as soon as it is focused.
    if (!term) return COMPANIES.slice(0, 6).map((item) => ({ ...item }));
    return COMPANIES.filter((item) => item.name.includes(term)).map((item) => ({ ...item }));
  },

  async uploadAttachment(file: File): Promise<AttachmentItem> {
    await wait();
    if (file.size > 10 * 1024 * 1024) throw new Error('单个附件不能超过 10 MB');
    return {
      uid: `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      size: file.size,
      mime: file.type || 'application/octet-stream',
    };
  },

  async submitStep(_stepId: string, values: FormValues): Promise<SubmitStepResult> {
    await wait();
    const fieldErrors = validateStep(values);
    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, message: '提交未通过服务端校验，请按字段提示修正', fieldErrors };
    }
    return { ok: true, message: '步骤已完成，输出已保存（mock）' };
  },

  async skipStep(_stepId: string, reason: string): Promise<SkipStepResult> {
    await wait();
    if (textLength(reason) < 5) {
      return { ok: false, message: '跳过原因不少于 5 个字' };
    }
    return { ok: true, message: '步骤已跳过（mock）' };
  },

  async blockStep(_stepId: string, reason: string, expectedResolveDate: string): Promise<BlockStepResult> {
    await wait();
    const fieldErrors: FieldErrors = {};
    if (!reason.trim()) fieldErrors.reason = '受阻原因为必填项';
    if (!expectedResolveDate) fieldErrors.expectedResolveDate = '预计解除日期为必填项';
    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, message: '受阻信息不完整', fieldErrors };
    }
    return {
      ok: true,
      message: '步骤已标记为受阻（mock）',
      blocked: {
        stepId: _stepId,
        reason: reason.trim(),
        expectedResolveDate,
        blockedAt: new Date().toISOString(),
      },
    };
  },

  async resolveBlock(_stepId: string): Promise<ResolveBlockResult> {
    await wait();
    return { ok: true, message: '已解除受阻，可继续执行（mock）' };
  },
};
