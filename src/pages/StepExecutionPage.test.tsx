import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StepExecutionPage } from './StepExecutionPage';
import { clearDictCache } from '../sop/form/useDictOptions';
import { setMockLatency } from '../api/mock/mockApi';

beforeEach(() => {
  setMockLatency(0);
  clearDictCache();
});

describe('StepExecutionPage', () => {
  it('shows the server field error under the matching field (AC2)', async () => {
    render(<StepExecutionPage />);

    const customerName = screen.getByPlaceholderText('请输入客户名称');
    await userEvent.clear(customerName);
    await userEvent.type(customerName, '星野科技（示例）');
    await userEvent.click(screen.getByTestId('complete-button'));

    const error = await screen.findByTestId('error-customer_name');
    expect(error).toHaveTextContent('该客户在本步骤已有提交记录，请勿重复提交');
    expect(screen.getByTestId('field-customer_name')).toContainElement(error);
    expect(screen.queryByTestId('error-visit_summary')).not.toBeInTheDocument();
    expect(screen.getByText('提交未通过服务端校验，请按字段提示修正')).toBeInTheDocument();
  });

  it('clears the field error after the value is corrected and then completes', async () => {
    render(<StepExecutionPage />);

    const customerName = screen.getByPlaceholderText('请输入客户名称');
    await userEvent.clear(customerName);
    await userEvent.type(customerName, '星野科技（示例）');
    await userEvent.click(screen.getByTestId('complete-button'));
    expect(await screen.findByTestId('error-customer_name')).toBeInTheDocument();

    await userEvent.clear(customerName);
    await userEvent.type(customerName, '松间设计（示例）');
    expect(screen.queryByTestId('error-customer_name')).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId('complete-button'));
    expect(await screen.findByText('步骤已完成，输出已保存（mock）')).toBeInTheDocument();
  });

  it('requires a five-character skip reason in the page flow (AC3)', async () => {
    render(<StepExecutionPage />);

    await userEvent.click(screen.getByTestId('skip-button'));
    const reason = await screen.findByPlaceholderText('请说明跳过原因，不少于 5 个字');
    await userEvent.type(reason, '客户改期');
    expect(screen.getByTestId('skip-confirm')).toHaveAttribute('aria-disabled', 'true');

    await userEvent.type(reason, '了');
    await userEvent.click(screen.getByTestId('skip-confirm'));
    expect(await screen.findByText('步骤已跳过（mock）')).toBeInTheDocument();
  });

  it('blocks the step and shows the resolve button', async () => {
    render(<StepExecutionPage />);

    await userEvent.click(screen.getByTestId('block-button'));
    const reason = await screen.findByPlaceholderText(/客户场地排期未确认/);
    await userEvent.type(reason, '等待客户确认排期');
    expect(screen.getByTestId('block-confirm')).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(screen.getByTestId('quick-date-7'));
    await userEvent.click(screen.getByTestId('block-confirm'));

    const banner = await screen.findByTestId('blocked-banner');
    expect(banner).toHaveTextContent('等待客户确认排期');
    expect(screen.getByTestId('resolve-block')).toBeInTheDocument();
    expect(screen.getByTestId('complete-button')).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows the blocked banner in the blocked demo scene and resolves it', async () => {
    render(<StepExecutionPage scene="blocked" />);

    expect(screen.getByTestId('blocked-banner')).toBeInTheDocument();
    expect(screen.getByTestId('blocked-reason')).toHaveTextContent('客户场地排期尚未确认');
    expect(screen.getByTestId('complete-button')).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(screen.getByTestId('resolve-block'));
    expect(await screen.findByText('已解除受阻，可继续执行（mock）')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('blocked-banner')).not.toBeInTheDocument());
    expect(screen.getByTestId('complete-button')).toHaveAttribute('aria-disabled', 'false');
  });
});
