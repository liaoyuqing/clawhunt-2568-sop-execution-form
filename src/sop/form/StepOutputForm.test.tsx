import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StepOutputForm } from './StepOutputForm';
import { clearDictCache } from './useDictOptions';
import { mockApi, setMockLatency } from '../../api/mock/mockApi';
import { DEMO_VALUES, STEP_SCHEMA } from '../../api/mock/fixtures';
import type { AttachmentItem, FormValues } from './types';

const demoValues = DEMO_VALUES as unknown as FormValues;

beforeEach(() => {
  setMockLatency(0);
  clearDictCache();
});

/** Controlled wrapper for the text sanitisation assertions. */
function TextHarness(): React.ReactElement {
  const [values, setValues] = useState<FormValues>({});
  return (
    <StepOutputForm
      schema={STEP_SCHEMA}
      values={values}
      onChange={(key, value) => setValues((previous) => ({ ...previous, [key]: value }))}
    />
  );
}

/** Controlled wrapper so relation selection round-trips through form state. */
function RelationHarness(): React.ReactElement {
  const [values, setValues] = useState<FormValues>({
    related_company: { id: 'c-1002', name: '云岭咨询（示例）', extra: '管理咨询 · 会员企业' },
  });
  return (
    <StepOutputForm
      schema={STEP_SCHEMA}
      values={values}
      onChange={(key, value) => setValues((previous) => ({ ...previous, [key]: value }))}
    />
  );
}

async function waitForDefaultCandidates(): Promise<void> {
  await waitFor(() => {
    expect(screen.getByTestId('relation-option-c-1001')).toBeInTheDocument();
  });
}

describe('StepOutputForm', () => {
  it('renders all ten field types in one form', () => {
    const { container } = render(
      <StepOutputForm schema={STEP_SCHEMA} values={demoValues} onChange={vi.fn()} />,
    );

    const fieldNodes = Array.from(container.querySelectorAll('[data-field-type]'));
    expect(fieldNodes).toHaveLength(10);
    const types = fieldNodes.map((node) => node.getAttribute('data-field-type'));
    expect(new Set(types).size).toBe(10);
    expect(types).toEqual([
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
    ]);
  });

  it('loads dictionary options from the dictionary API', async () => {
    const fetchSpy = vi.spyOn(mockApi, 'fetchDict');
    render(<StepOutputForm schema={STEP_SCHEMA} values={demoValues} onChange={vi.fn()} />);

    expect(await screen.findByText('金卡会员')).toBeInTheDocument();
    expect(await screen.findByText('资源对接')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith('member_level');
    expect(fetchSpy).toHaveBeenCalledWith('service_items');
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
  });

  it('renders a field error directly below the matching control', () => {
    render(
      <StepOutputForm
        schema={STEP_SCHEMA}
        values={demoValues}
        errors={{ customer_name: '该客户在本步骤已有提交记录，请勿重复提交' }}
        onChange={vi.fn()}
      />,
    );

    const field = screen.getByTestId('field-customer_name');
    const error = screen.getByTestId('error-customer_name');
    expect(field).toContainElement(error);
    expect(error).toHaveTextContent('该客户在本步骤已有提交记录，请勿重复提交');

    const control = field.querySelector('.sop-field__control');
    expect(control).not.toBeNull();
    if (control) {
      const position = control.compareDocumentPosition(error);
      expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(screen.queryByTestId('error-visit_summary')).not.toBeInTheDocument();
  });

  it('uploads an attachment through the mock upload endpoint', async () => {
    const onChange = vi.fn();
    render(<StepOutputForm schema={STEP_SCHEMA} values={{}} onChange={onChange} />);

    const file = new File(['回访纪要内容'], '回访纪要.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByTestId('attachment-input-attachments'), { target: { files: [file] } });

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const [key, value] = onChange.mock.calls[onChange.mock.calls.length - 1] as [string, AttachmentItem[]];
    expect(key).toBe('attachments');
    expect(value[0].name).toBe('回访纪要.txt');
    expect(value[0].size).toBeGreaterThan(0);
  });

  it('starts empty and filters relation candidates from a searchable combobox', async () => {
    const onChange = vi.fn();
    render(<StepOutputForm schema={STEP_SCHEMA} values={{}} onChange={onChange} />);

    const input = screen.getByPlaceholderText('输入企业名称搜索');
    expect(input).toHaveValue('');
    expect(screen.queryByTestId('relation-selected-related_company')).not.toBeInTheDocument();

    await userEvent.click(input);
    await waitForDefaultCandidates();
    const panel = screen.getByTestId('relation-listbox-related_company');
    expect(within(panel).getAllByRole('option')).toHaveLength(6);

    await userEvent.type(input, '星野');
    await waitFor(() => {
      expect(screen.getByTestId('relation-option-c-1001')).toBeInTheDocument();
      expect(screen.queryByTestId('relation-option-c-1002')).not.toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId('relation-option-c-1001'));
    expect(onChange).toHaveBeenLastCalledWith(
      'related_company',
      expect.objectContaining({ id: 'c-1001', name: '星野科技（示例）' }),
    );
    // A relation value is a single object, never an appended array.
    expect(onChange.mock.calls.every(([, value]) => !Array.isArray(value))).toBe(true);
  });

  it('replaces the selected relation instead of appending and clears it back to empty', async () => {
    render(<RelationHarness />);

    const chip = screen.getByTestId('relation-selected-related_company');
    expect(chip).toHaveTextContent('云岭咨询（示例）');
    expect(chip).toHaveTextContent('c-1002');

    const input = screen.getByPlaceholderText('输入企业名称搜索');
    await userEvent.click(input);
    await userEvent.clear(input);
    await userEvent.type(input, '星野');
    await waitFor(() => expect(screen.getByTestId('relation-option-c-1001')).toBeInTheDocument());
    await userEvent.click(screen.getByTestId('relation-option-c-1001'));

    const replaced = screen.getByTestId('relation-selected-related_company');
    expect(replaced).toHaveTextContent('星野科技（示例）');
    expect(replaced).toHaveTextContent('c-1001');
    expect(replaced).not.toHaveTextContent('云岭咨询（示例）');
    expect(screen.getAllByTestId(/relation-selected-/)).toHaveLength(1);

    await userEvent.click(screen.getByTestId('relation-clear-related_company'));
    expect(screen.queryByTestId('relation-selected-related_company')).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText('输入企业名称搜索')).toHaveValue('');
  });

  it('supports keyboard selection in the relation combobox', async () => {
    const onChange = vi.fn();
    render(<StepOutputForm schema={STEP_SCHEMA} values={{}} onChange={onChange} />);

    const input = screen.getByPlaceholderText('输入企业名称搜索');
    await userEvent.click(input);
    await waitForDefaultCandidates();

    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(
      'related_company',
      expect.objectContaining({ id: 'c-1002', name: '云岭咨询（示例）' }),
    );
  });

  it('strips control characters and enforces the field maxLength with a visible notice (safety)', () => {
    render(<TextHarness />);

    const name = screen.getByPlaceholderText('请输入客户名称');
    fireEvent.change(name, { target: { value: '张\u0001三\u0007' } });
    expect(name).toHaveValue('张三');
    expect(screen.getByTestId('text-notice-customer_name')).toHaveTextContent('已剔除 2 个不可见控制字符');

    const tooLong = '客'.repeat(45);
    fireEvent.change(name, { target: { value: tooLong } });
    expect((name as HTMLInputElement).value).toHaveLength(40);
    expect(screen.getByTestId('text-notice-customer_name')).toHaveTextContent('已按字段上限 40 字截断');
  });

  it('renders text payloads as inert text and never injects markup (XSS safety)', () => {
    const payload = '<img src=x onerror=alert(1)>';
    const { container } = render(
      <StepOutputForm
        schema={STEP_SCHEMA}
        values={{ ...demoValues, customer_name: payload, related_company: { id: 'c-9999', name: payload } }}
        onChange={vi.fn()}
      />,
    );

    // The text field keeps the payload verbatim as a value, not as markup.
    const input = screen.getByPlaceholderText('请输入客户名称') as HTMLInputElement;
    expect(input.value).toBe(payload);
    const customerField = screen.getByTestId('field-customer_name');
    expect(within(customerField).getByDisplayValue(payload)).toBeInTheDocument();

    // The relation chip renders its name as a real text node, which is the
    // escaping path a template could hit: it must stay text, never an element.
    expect(screen.getByText(payload)).toBeInTheDocument();
    // No executable element may be created from the payload (the input keeps it
    // as an attribute value, which is inert and never parsed as markup).
    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect(container.querySelectorAll('script, iframe')).toHaveLength(0);
    // The only svg icons are TDesign's own number/date controls, not payload output.
    expect(container.querySelectorAll('img')).toHaveLength(0);
  });
});