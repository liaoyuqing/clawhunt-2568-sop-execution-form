/** Shape of one step-output field, as defined by the template editor (S3-SOP-010). */
export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'datetime'
  | 'single_select'
  | 'multi_select'
  | 'attachment'
  | 'relation'
  | 'switch';

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: '单行文本',
  textarea: '多行文本',
  number: '数字',
  date: '日期',
  datetime: '日期时间',
  single_select: '单选',
  multi_select: '多选',
  attachment: '附件',
  relation: '关联对象',
  switch: '开关',
};

/** The ten supported types, used by the template editor palette and by tests. */
export const FIELD_TYPES: FieldType[] = [
  'text',
  'textarea',
  'number',
  'date',
  'datetime',
  'single_select',
  'multi_select',
  'attachment',
  'relation',
  'switch',
];

export interface DictOption {
  value: string;
  label: string;
}

export interface AttachmentItem {
  uid: string;
  name: string;
  size: number;
  mime: string;
}

export interface RelationItem {
  id: string;
  name: string;
  extra?: string;
}

export interface FieldSchema {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  /** Dictionary code, resolved through the dictionary service at render time. */
  dictCode?: string;
  /** Object type passed to the relation selector search endpoint. */
  relationType?: string;
  disabled?: boolean;
  /** Hard length cap for text and textarea fields, in characters. */
  maxLength?: number;
}

export interface StepSchema {
  stepId: string;
  stepName: string;
  outputTitle: string;
  fields: FieldSchema[];
}

export type FieldValue =
  | string
  | number
  | boolean
  | null
  | string[]
  | AttachmentItem[]
  | RelationItem;

export type FormValues = Record<string, FieldValue>;

/** Field-level errors keyed by field key; rendered directly below the matching control. */
export type FieldErrors = Record<string, string>;
