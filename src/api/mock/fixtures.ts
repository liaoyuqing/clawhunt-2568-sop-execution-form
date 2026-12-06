import type { AttachmentItem, DictOption, RelationItem, StepSchema } from '../../sop/form/types';

/** Demo step used by the execution page, the template preview and the unit tests. */
export const STEP_SCHEMA: StepSchema = {
  stepId: 'step-visit-followup',
  stepName: '客户回访',
  outputTitle: '回访记录',
  fields: [
    {
      key: 'customer_name',
      label: '客户名称',
      type: 'text',
      required: true,
      placeholder: '请输入客户名称',
      help: '与关联企业选择器的结果保持一致',
      maxLength: 40,
    },
    {
      key: 'visit_summary',
      label: '回访摘要',
      type: 'textarea',
      required: true,
      placeholder: '记录本次回访的关键结论、客户诉求与待办',
      maxLength: 500,
    },
    {
      key: 'deal_amount_cents',
      label: '成交金额（分）',
      type: 'number',
      required: true,
      help: '金额以分存储，示例上限 9999999 分',
    },
    { key: 'next_follow_up_date', label: '下次跟进日期', type: 'date', required: true },
    { key: 'appointment_at', label: '预约到访时间', type: 'datetime' },
    {
      key: 'member_level',
      label: '会员等级',
      type: 'single_select',
      required: true,
      dictCode: 'member_level',
    },
    {
      key: 'service_items',
      label: '意向服务项目',
      type: 'multi_select',
      required: true,
      dictCode: 'service_items',
    },
    {
      key: 'attachments',
      label: '附件材料',
      type: 'attachment',
      help: '回访纪要、现场照片等，示例上传走本地 mock',
    },
    {
      key: 'related_company',
      label: '关联企业',
      type: 'relation',
      relationType: 'company',
      help: '单选：输入关键字后在下拉候选中选择一家企业',
    },
    {
      key: 'needs_manager',
      label: '需要客户经理跟进',
      type: 'switch',
    },
  ],
};

export const DICTS: Record<string, DictOption[]> = {
  member_level: [
    { value: 'standard', label: '普通会员' },
    { value: 'silver', label: '银卡会员' },
    { value: 'gold', label: '金卡会员' },
    { value: 'diamond', label: '钻石会员' },
  ],
  service_items: [
    { value: 'venue', label: '场地预约' },
    { value: 'meeting', label: '会务服务' },
    { value: 'policy', label: '政策咨询' },
    { value: 'match', label: '资源对接' },
    { value: 'training', label: '专题培训' },
  ],
};

/** Fictional company master data; names are invented for the demo only. */
export const COMPANIES: RelationItem[] = [
  { id: 'c-1001', name: '星野科技（示例）', extra: '信息技术 · 会员企业' },
  { id: 'c-1002', name: '云岭咨询（示例）', extra: '管理咨询 · 会员企业' },
  { id: 'c-1003', name: '松间设计（示例）', extra: '空间设计 · 会员企业' },
  { id: 'c-1004', name: '川行物流（示例）', extra: '供应链 · 会员企业' },
  { id: 'c-1005', name: '木棉文化（示例）', extra: '品牌策划 · 会员企业' },
  { id: 'c-1006', name: '北辰数据（示例）', extra: '数据服务 · 会员企业' },
];

function isoDaysFromNow(days: number): string {
  const target = new Date();
  target.setDate(target.getDate() + days);
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${target.getFullYear()}-${month}-${day}`;
}

export const DEMO_VALUES: Record<string, unknown> = {
  customer_name: '云岭咨询（示例）',
  visit_summary: '客户计划在四季度举办两场产业对接活动，需要场地与会务打包支持。',
  deal_amount_cents: 128000,
  next_follow_up_date: isoDaysFromNow(10),
  appointment_at: `${isoDaysFromNow(12)} 14:30`,
  member_level: 'gold',
  service_items: ['venue', 'meeting'],
  attachments: [
    { uid: 'att-1', name: '回访纪要-20261205.pdf', size: 245760, mime: 'application/pdf' },
  ] as AttachmentItem[],
  related_company: { id: 'c-1002', name: '云岭咨询（示例）', extra: '管理咨询 · 会员企业' } as RelationItem,
  needs_manager: true,
};

export const BLOCKED_DEMO = {
  stepId: 'step-visit-followup',
  reason: '客户场地排期尚未确认，需等待对方内部审批',
  expectedResolveDate: '2026-12-20',
  blockedAt: '2026-12-06T05:10:00.000Z',
};
