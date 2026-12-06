import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Button, Checkbox, DatePicker, Input, InputNumber, Radio, Switch, Textarea } from 'tdesign-react';
import type {
  AttachmentItem,
  FieldSchema,
  FieldValue,
  RelationItem,
} from './types';
import { useDictOptions } from './useDictOptions';
import { describeTextNotice, sanitizeText } from './textSafety';
import { mockApi } from '../../api/mock/mockApi';

export interface FieldControlProps {
  field: FieldSchema;
  value: FieldValue;
  disabled: boolean;
  onChange: (value: FieldValue) => void;
  /** Screenshot-only hook: open the relation combobox on mount. */
  autoOpenRelation?: boolean;
}

function asText(value: FieldValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function asNumber(value: FieldValue): number | undefined {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return undefined;
}

function asStringArray(value: FieldValue): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function asAttachments(value: FieldValue): AttachmentItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is AttachmentItem => {
    const candidate = item as AttachmentItem;
    return Boolean(candidate && candidate.uid && candidate.name);
  });
}

/** The relation field is a single-value selector, never a list of appended rows. */
function asRelation(value: FieldValue): RelationItem | null {
  if (!value || Array.isArray(value) || typeof value !== 'object') return null;
  const candidate = value as RelationItem;
  return candidate.id && candidate.name ? candidate : null;
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/**
 * Dictionary-driven choice control. The options always come from the
 * dictionary service, which is what the template editor expects as well.
 */
function DictChoiceControl(props: FieldControlProps): React.ReactElement {
  const { field, value, disabled, onChange } = props;
  const { options, loading, error } = useDictOptions(field.dictCode);

  if (loading) {
    return <span className="sop-field__hint" data-testid={`dict-loading-${field.key}`}>选项加载中…</span>;
  }
  if (error) {
    return <span className="sop-field__error">选项加载失败：{error}</span>;
  }

  if (field.type === 'single_select') {
    return (
      <Radio.Group
        value={asText(value)}
        disabled={disabled}
        onChange={(next) => onChange(String(next))}
      >
        {options.map((option) => (
          <Radio key={option.value} value={option.value}>
            {option.label}
          </Radio>
        ))}
      </Radio.Group>
    );
  }

  return (
    <Checkbox.Group
      value={asStringArray(value)}
      disabled={disabled}
      onChange={(next) => onChange(next.map(String))}
    >
      {options.map((option) => (
        <Checkbox key={option.value} value={option.value}>
          {option.label}
        </Checkbox>
      ))}
    </Checkbox.Group>
  );
}

/**
 * Text and textarea fields. Values are always rendered as plain text (React
 * escapes them); control characters are stripped and the field maxLength is
 * enforced before the value reaches the form state.
 */
function TextControl(props: FieldControlProps & { multiline?: boolean }): React.ReactElement {
  const { field, value, disabled, onChange, multiline = false } = props;
  const raw = asText(value);
  const rendered = sanitizeText(raw, field.maxLength, multiline);
  const [notice, setNotice] = useState<string | null>(null);
  const shownNotice = notice ?? describeTextNotice(rendered, field.maxLength);
  const noticeId = `text-notice-${field.key}`;

  const handleChange = (next: string): void => {
    const result = sanitizeText(next, field.maxLength, multiline);
    setNotice(describeTextNotice(result, field.maxLength));
    onChange(result.value);
  };

  return (
    <div className="sop-text" data-testid={`text-${field.key}`}>
      {multiline ? (
        <Textarea
          value={rendered.value}
          disabled={disabled}
          placeholder={field.placeholder}
          autosize={{ minRows: 2, maxRows: 4 }}
          aria-describedby={shownNotice ? noticeId : undefined}
          onChange={(next) => handleChange(String(next))}
        />
      ) : (
        <Input
          value={rendered.value}
          disabled={disabled}
          placeholder={field.placeholder}
          aria-describedby={shownNotice ? noticeId : undefined}
          onChange={(next) => handleChange(String(next))}
        />
      )}
      {shownNotice && (
        <p className="sop-field__hint" id={noticeId} data-testid={`text-notice-${field.key}`}>
          {shownNotice}
        </p>
      )}
    </div>
  );
}

interface RelationState {
  open: boolean;
  query: string;
  results: RelationItem[];
  loading: boolean;
  activeIndex: number;
}

/**
 * Relation selector: a searchable single-select combobox. Typing filters the
 * candidates in a dropdown; picking a row replaces the current value (there is
 * never more than one), and the clear button returns the field to empty.
 */
function RelationControl(props: FieldControlProps): React.ReactElement {
  const { field, value, disabled, onChange, autoOpenRelation = false } = props;
  const selected = asRelation(value);
  const objectType = field.relationType ?? 'company';
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RelationState>(() => ({
    open: Boolean(autoOpenRelation && !disabled),
    query: autoOpenRelation ? '星' : selected?.name ?? '',
    results: [],
    loading: Boolean(autoOpenRelation && !disabled),
    activeIndex: 0,
  }));
  const { open, query, results, loading, activeIndex } = state;

  // Keep the input text in sync when the selected value changes from outside,
  // without clobbering the initial keyword of the screenshot scene on mount.
  const lastSelectedId = useRef<string | null>(selected?.id ?? null);
  useEffect(() => {
    const id = selected?.id ?? null;
    if (lastSelectedId.current === id) return;
    lastSelectedId.current = id;
    setState((previous) => ({ ...previous, query: selected?.name ?? '' }));
  }, [selected?.id, selected?.name]);

  // Load candidates whenever the dropdown opens or the keyword changes.
  useEffect(() => {
    if (!open || disabled) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setState((previous) => ({ ...previous, loading: true }));
      mockApi
        .searchRelations(objectType, query.trim())
        .then((found) => {
          if (cancelled) return;
          setState((previous) => ({ ...previous, results: found, loading: false, activeIndex: 0 }));
        })
        .catch(() => {
          if (cancelled) return;
          setState((previous) => ({ ...previous, results: [], loading: false }));
        });
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query, objectType, disabled]);

  // Close the dropdown when clicking outside of the control.
  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent): void => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setState((previous) => ({ ...previous, open: false }));
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const pick = (item: RelationItem): void => {
    onChange(item);
    setState((previous) => ({ ...previous, query: item.name, open: false, activeIndex: 0 }));
  };

  const clear = (): void => {
    onChange(null);
    setState((previous) => ({ ...previous, query: '', open: false, results: [], activeIndex: 0 }));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setState((previous) => ({
        ...previous,
        open: true,
        activeIndex: previous.results.length === 0
          ? 0
          : Math.min(previous.activeIndex + 1, previous.results.length - 1),
      }));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setState((previous) => ({ ...previous, activeIndex: Math.max(previous.activeIndex - 1, 0) }));
      return;
    }
    if (event.key === 'Enter') {
      const candidate = results[activeIndex];
      if (open && candidate) {
        event.preventDefault();
        pick(candidate);
      }
      return;
    }
    if (event.key === 'Escape') {
      setState((previous) => ({ ...previous, open: false, query: selected?.name ?? '' }));
    }
  };

  return (
    <div className="sop-relation" data-testid={`relation-${field.key}`}>
      {selected && (
        <div className="sop-relation__chip" data-testid={`relation-selected-${field.key}`}>
          <span className="sop-relation__chip-name">{selected.name}</span>
          <code className="sop-relation__chip-id">{selected.id}</code>
          {!disabled && (
            <Button
              size="small"
              variant="text"
              aria-label="清除已选"
              data-testid={`relation-clear-${field.key}`}
              onClick={clear}
            >
              清除
            </Button>
          )}
        </div>
      )}
      <div className="sop-relation__combo" ref={wrapperRef} onKeyDown={handleKeyDown}>
        <Input
          value={query}
          disabled={disabled}
          placeholder="输入企业名称搜索"
          data-testid={`relation-input-${field.key}`}
          onFocus={() => {
            if (!disabled) setState((previous) => ({ ...previous, open: true }));
          }}
          onChange={(next) => {
            setState((previous) => ({ ...previous, query: String(next), open: true }));
          }}
        />
        {open && (
          <div className="sop-relation__panel" data-testid={`relation-listbox-${field.key}`}>
            {loading && <p className="sop-field__hint">搜索中…</p>}
            {!loading && results.length === 0 && (
              <p className="sop-relation__empty">未找到匹配企业</p>
            )}
            {!loading && results.length > 0 && (
              <ul className="sop-relation__options" role="listbox">
                {results.map((item, index) => (
                  <li key={item.id} role="option" aria-selected={index === activeIndex}>
                    <button
                      type="button"
                      className={`sop-relation__option${index === activeIndex ? ' is-active' : ''}`}
                      data-testid={`relation-option-${item.id}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => pick(item)}
                    >
                      <strong>{item.name}</strong>
                      {item.extra && <span>{item.extra}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Attachment control backed by the mock upload endpoint. */
function AttachmentControl(props: FieldControlProps): React.ReactElement {
  const { field, value, disabled, onChange } = props;
  const items = asAttachments(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFiles = async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const uploaded = await mockApi.uploadAttachment(file);
      onChange([...items, uploaded]);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : String(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="sop-attachment" data-testid={`attachment-${field.key}`}>
      <input
        ref={inputRef}
        type="file"
        className="sop-attachment__input"
        data-testid={`attachment-input-${field.key}`}
        aria-label="上传附件"
        onChange={handleFiles}
        disabled={disabled}
      />
      <div className="sop-attachment__bar">
        <Button
          size="small"
          variant="outline"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? '上传中…' : '选择文件'}
        </Button>
        <span className="sop-field__hint">单个文件不超过 10 MB</span>
      </div>
      {uploadError && <p className="sop-field__error">{uploadError}</p>}
      {items.length > 0 && (
        <ul className="sop-attachment__list">
          {items.map((item) => (
            <li key={item.uid}>
              <span className="sop-attachment__name">{item.name}</span>
              <span className="sop-attachment__size">{formatSize(item.size)}</span>
              {!disabled && (
                <Button
                  size="small"
                  variant="text"
                  theme="danger"
                  onClick={() => onChange(items.filter((entry) => entry.uid !== item.uid))}
                >
                  移除
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FieldControl(props: FieldControlProps): React.ReactElement {
  const { field, value, disabled, onChange, autoOpenRelation } = props;

  switch (field.type) {
    case 'text':
      return <TextControl field={field} value={value} disabled={disabled} onChange={onChange} />;
    case 'textarea':
      return <TextControl field={field} value={value} disabled={disabled} onChange={onChange} multiline />;
    case 'number':
      return (
        <InputNumber
          value={asNumber(value)}
          disabled={disabled}
          placeholder={field.placeholder}
          onChange={(next) => {
            if (next === '' || next === null || next === undefined) {
              onChange(null);
              return;
            }
            onChange(Number(next));
          }}
        />
      );
    case 'date':
      return (
        <DatePicker
          value={asText(value)}
          disabled={disabled}
          placeholder="选择日期"
          format="YYYY-MM-DD"
          onChange={(next) => onChange(next ? String(next) : '')}
        />
      );
    case 'datetime':
      return (
        <DatePicker
          value={asText(value)}
          disabled={disabled}
          placeholder="选择日期与时间"
          format="YYYY-MM-DD HH:mm"
          enableTimePicker
          onChange={(next) => onChange(next ? String(next) : '')}
        />
      );
    case 'single_select':
    case 'multi_select':
      return <DictChoiceControl {...props} />;
    case 'attachment':
      return <AttachmentControl {...props} />;
    case 'relation':
      return <RelationControl {...props} autoOpenRelation={autoOpenRelation} />;
    case 'switch':
      return (
        <Switch
          value={Boolean(value)}
          disabled={disabled}
          onChange={(next) => onChange(Boolean(next))}
        />
      );
    default:
      return <span className="sop-field__hint">不支持的字段类型</span>;
  }
}