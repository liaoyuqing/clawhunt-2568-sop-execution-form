/** Text hardening shared by the text and textarea controls. */
export interface TextSanitizeResult {
  /** Value that is safe to render: control characters removed, optional length cap applied. */
  value: string;
  /** Number of code points removed because they were control characters. */
  stripped: number;
  /** True when the value was cut at the field maxLength. */
  truncated: boolean;
}

// C0/C1 control characters. Textareas keep line breaks and tabs.
const MULTILINE_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const SINGLE_LINE_CONTROL = /[\u0000-\u001F\u007F-\u009F]/g;

export function sanitizeText(raw: string, maxLength?: number, multiline = false): TextSanitizeResult {
  const pattern = multiline ? MULTILINE_CONTROL : SINGLE_LINE_CONTROL;
  const withoutControl = raw.replace(pattern, '');
  const stripped = Array.from(raw).length - Array.from(withoutControl).length;
  const chars = Array.from(withoutControl);
  const limit = typeof maxLength === 'number' && maxLength > 0 ? maxLength : 0;
  const truncated = limit > 0 && chars.length > limit;
  return {
    value: truncated ? chars.slice(0, limit).join('') : withoutControl,
    stripped,
    truncated,
  };
}

export function describeTextNotice(result: TextSanitizeResult, maxLength?: number): string | null {
  const parts: string[] = [];
  if (result.stripped > 0) parts.push(`已剔除 ${result.stripped} 个不可见控制字符`);
  if (result.truncated) parts.push(`已按字段上限 ${maxLength ?? 0} 字截断`);
  return parts.length > 0 ? parts.join('，') : null;
}
