import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SkipStepDialog, validateSkipReason } from './SkipStepDialog';
import { BlockStepDialog, validateBlockDraft } from './BlockStepDialog';

describe('SkipStepDialog', () => {
  it('keeps confirm disabled until the reason has at least five characters (AC3)', async () => {
    const onConfirm = vi.fn();
    render(<SkipStepDialog visible onCancel={vi.fn()} onConfirm={onConfirm} />);

    const reason = screen.getByPlaceholderText('请说明跳过原因，不少于 5 个字');
    await userEvent.type(reason, '客户改期');

    expect(screen.getByTestId('skip-counter')).toHaveTextContent('4 / 5 字');
    expect(screen.getByTestId('skip-error')).toHaveTextContent('跳过原因不少于 5 个字');
    expect(screen.getByTestId('skip-confirm')).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(screen.getByTestId('skip-confirm'));
    expect(onConfirm).not.toHaveBeenCalled();

    await userEvent.type(reason, '了');
    expect(screen.getByTestId('skip-counter')).toHaveTextContent('5 / 5 字');
    expect(screen.getByTestId('skip-confirm')).toHaveAttribute('aria-disabled', 'false');
    await userEvent.click(screen.getByTestId('skip-confirm'));
    expect(onConfirm).toHaveBeenCalledWith('客户改期了');
  });

  it('validates the reason with a pure helper', () => {
    expect(validateSkipReason('')).toBe('跳过原因为必填项');
    expect(validateSkipReason('一二三四')).toBe('跳过原因不少于 5 个字（当前 4 个字）');
    expect(validateSkipReason('一二三四五')).toBeNull();
  });
});

describe('BlockStepDialog', () => {
  it('keeps confirm disabled when the expected resolve date is missing (AC4)', async () => {
    const onConfirm = vi.fn();
    render(<BlockStepDialog visible onCancel={vi.fn()} onConfirm={onConfirm} />);

    const reason = screen.getByPlaceholderText(/客户场地排期未确认/);
    await userEvent.type(reason, '等待客户确认排期');

    expect(screen.getByTestId('block-error-date')).toHaveTextContent('预计解除日期为必填项');
    expect(screen.getByTestId('block-confirm')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByTestId('block-confirm'));
    expect(onConfirm).not.toHaveBeenCalled();

    await userEvent.click(screen.getByTestId('quick-date-7'));
    expect(screen.getByTestId('block-confirm')).toHaveAttribute('aria-disabled', 'false');
    await userEvent.click(screen.getByTestId('block-confirm'));
    expect(onConfirm).toHaveBeenCalledWith({
      reason: '等待客户确认排期',
      expectedResolveDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
  });

  it('requires the block reason as well', async () => {
    const onConfirm = vi.fn();
    render(<BlockStepDialog visible onCancel={vi.fn()} onConfirm={onConfirm} />);
    await userEvent.click(screen.getByTestId('quick-date-7'));
    expect(screen.getByTestId('block-confirm')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByTestId('block-confirm'));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('validates the block draft with a pure helper', () => {
    expect(validateBlockDraft('', '')).toEqual({
      reason: '受阻原因为必填项',
      expectedResolveDate: '预计解除日期为必填项',
    });
    expect(validateBlockDraft('等待排期', '2026-12-20')).toEqual({});
  });
});
