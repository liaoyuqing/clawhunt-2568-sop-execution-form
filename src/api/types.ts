import type {
  AttachmentItem,
  DictOption,
  FieldErrors,
  FormValues,
  RelationItem,
  StepSchema,
} from '../sop/form/types';

export interface SubmitStepResult {
  ok: boolean;
  message: string;
  /** Server-side, field-level validation errors keyed by field key. */
  fieldErrors?: FieldErrors;
}

export interface SkipStepResult {
  ok: boolean;
  message: string;
}

export interface BlockedState {
  stepId: string;
  reason: string;
  expectedResolveDate: string;
  blockedAt: string;
}

export interface BlockStepResult {
  ok: boolean;
  message: string;
  blocked?: BlockedState;
  /** Present when the server rejects the draft (kept for parity with submit). */
  fieldErrors?: FieldErrors;
}

export interface ResolveBlockResult {
  ok: boolean;
  message: string;
}

export interface SopApi {
  fetchDict(code: string): Promise<DictOption[]>;
  fetchStepSchema(stepId: string): Promise<StepSchema>;
  searchRelations(objectType: string, keyword: string): Promise<RelationItem[]>;
  uploadAttachment(file: File): Promise<AttachmentItem>;
  submitStep(stepId: string, values: FormValues): Promise<SubmitStepResult>;
  skipStep(stepId: string, reason: string): Promise<SkipStepResult>;
  blockStep(stepId: string, reason: string, expectedResolveDate: string): Promise<BlockStepResult>;
  resolveBlock(stepId: string): Promise<ResolveBlockResult>;
}
