import type React from 'react';
import { FIELD_TYPE_LABELS } from './types';
import type { FieldErrors, FieldSchema, FieldValue, FormValues, StepSchema } from './types';
import { FieldControl } from './FieldControl';

export interface StepOutputFormProps {
  schema: StepSchema;
  values: FormValues;
  errors?: FieldErrors;
  onChange: (key: string, value: FieldValue) => void;
  /** 'preview' renders the same fields read-only for the template editor. */
  mode?: 'edit' | 'preview';
  disabled?: boolean;
  /** Screenshot-only hook: open this relation field's combobox on mount. */
  autoOpenRelationKey?: string;
}

interface FieldRowProps {
  field: FieldSchema;
  value: FieldValue;
  error?: string;
  disabled: boolean;
  onChange: (key: string, value: FieldValue) => void;
  autoOpenRelation?: boolean;
}

function FieldRow({ field, value, error, disabled, onChange, autoOpenRelation }: FieldRowProps): React.ReactElement {
  return (
    <div
      className={`sop-field${error ? ' sop-field--error' : ''}`}
      data-testid={`field-${field.key}`}
      data-field-type={field.type}
    >
      <div className="sop-field__head">
        <label className="sop-field__label" htmlFor={`sop-field-input-${field.key}`}>
          {field.label}
          {field.required && <span className="sop-field__required" aria-hidden="true">*</span>}
        </label>
        <span className="sop-field__type">{FIELD_TYPE_LABELS[field.type]}</span>
      </div>
      <div className="sop-field__control" id={`sop-field-input-${field.key}`}>
        <FieldControl
          field={field}
          value={value}
          disabled={disabled}
          autoOpenRelation={autoOpenRelation}
          onChange={(next) => onChange(field.key, next)}
        />
      </div>
      {field.help && <p className="sop-field__help">{field.help}</p>}
      {error && (
        <p className="sop-field__error" role="alert" data-testid={`error-${field.key}`}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Step output form renderer. It is intentionally schema-driven and free of page
 * concerns so that the execution page and the template editor preview share it.
 */
export function StepOutputForm(props: StepOutputFormProps): React.ReactElement {
  const { schema, values, errors, onChange, mode = 'edit', disabled = false, autoOpenRelationKey } = props;
  const readOnly = mode === 'preview' || disabled;

  return (
    <section className="sop-form" data-testid="sop-output-form" data-mode={mode}>
      <header className="sop-form__header">
        <div>
          <h3 className="sop-form__title">{schema.outputTitle}</h3>
          <p className="sop-form__subtitle">
            {schema.stepName} · 步骤输出 · 共 {schema.fields.length} 个字段
          </p>
        </div>
        {mode === 'preview' && <span className="sop-form__badge">模板预览（只读）</span>}
      </header>
      <div className="sop-form__fields">
        {schema.fields.map((field) => (
          <FieldRow
            key={field.key}
            field={field}
            value={values[field.key] ?? null}
            error={errors?.[field.key]}
            disabled={readOnly || Boolean(field.disabled)}
            autoOpenRelation={field.key === autoOpenRelationKey}
            onChange={onChange}
          />
        ))}
      </div>
    </section>
  );
}
