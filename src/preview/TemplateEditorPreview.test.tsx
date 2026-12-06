import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TemplateEditorPreview } from './TemplateEditorPreview';
import { clearDictCache } from '../sop/form/useDictOptions';
import { setMockLatency } from '../api/mock/mockApi';

beforeEach(() => {
  setMockLatency(0);
  clearDictCache();
});

describe('TemplateEditorPreview', () => {
  it('reuses the output form renderer in read-only preview mode', async () => {
    const { container } = render(<TemplateEditorPreview />);

    const form = screen.getByTestId('sop-output-form');
    expect(form).toHaveAttribute('data-mode', 'preview');
    expect(container.querySelectorAll('.sop-form [data-field-type]')).toHaveLength(10);
    expect(container.querySelectorAll('.editor__item')).toHaveLength(10);

    expect(screen.getByPlaceholderText('请输入客户名称')).toBeDisabled();
    expect(screen.queryByTestId('complete-button')).not.toBeInTheDocument();
    expect(await screen.findByText('金卡会员')).toBeInTheDocument();
  });
});
