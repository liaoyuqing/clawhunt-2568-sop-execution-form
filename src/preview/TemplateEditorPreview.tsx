import type React from 'react';
import { useMemo } from 'react';
import { StepOutputForm } from '../sop/form/StepOutputForm';
import { FIELD_TYPE_LABELS, FIELD_TYPES } from '../sop/form/types';
import type { FieldValue, FormValues } from '../sop/form/types';
import { DEMO_VALUES, STEP_SCHEMA } from '../api/mock/fixtures';

/**
 * Template editor preview: the same StepOutputForm component rendered read-only,
 * which is why the renderer lives in its own module instead of inside the page.
 */
export function TemplateEditorPreview(): React.ReactElement {
  const values = useMemo(() => ({ ...(DEMO_VALUES as unknown as FormValues) }), []);

  const noop = (_key: string, _value: FieldValue): void => {
    void _key;
    void _value;
  };

  return (
    <div className="editor">
      <aside className="editor__palette">
        <h2 className="editor__title">字段类型</h2>
        <p className="editor__subtitle">S3-SOP-010 定义的 10 种字段</p>
        <ul className="editor__list">
          {FIELD_TYPES.map((type) => (
            <li key={type} className="editor__item" data-field-type={type}>
              <span>{FIELD_TYPE_LABELS[type]}</span>
              <code>{type}</code>
            </li>
          ))}
        </ul>
        <p className="editor__note">右侧为输出表单的只读预览，与执行页共用同一个渲染组件。</p>
      </aside>
      <main className="editor__canvas">
        <StepOutputForm
          schema={STEP_SCHEMA}
          values={values}
          onChange={noop}
          mode="preview"
        />
      </main>
    </div>
  );
}
