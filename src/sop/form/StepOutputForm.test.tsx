import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

  it('searches relation objects and adds the picked company', async () => {
    const onChange = vi.fn();
    render(<StepOutputForm schema={STEP_SCHEMA} values={{}} onChange={onChange} />);

    await userEvent.type(screen.getByPlaceholderText('输入企业名称关键字'), '星野');
    await userEvent.click(screen.getByRole('button', { name: '搜索' }));
    const option = await screen.findByText('星野科技（示例）');
    await userEvent.click(option);

    expect(onChange).toHaveBeenCalledWith('related_company', [
      expect.objectContaining({ id: 'c-1001', name: '星野科技（示例）' }),
    ]);
  });
});
