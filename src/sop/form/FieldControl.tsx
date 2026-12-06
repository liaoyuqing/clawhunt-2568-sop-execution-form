import type React from 'react';
import { useRef, useState } from 'react';
import { Button, Checkbox, DatePicker, Input, InputNumber, Radio, Switch, Textarea } from 'tdesign-react';
import type {
  AttachmentItem,
  FieldSchema,
  FieldValue,
  RelationItem,
} from './types';
import { useDictOptions } from './useDictOptions';
import { mockApi } from '../../api/mock/mockApi';

export interface FieldControlProps {
  field: FieldSchema;
  value: FieldValue;
  disabled: boolean;
  onChange: (value: FieldValue) => void;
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

function asRelations(value: FieldValue): RelationItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is RelationItem => {
    const candidate = item as RelationItem;
    return Boolean(candidate && candidate.id && candidate.name);
  });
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

/** Relation selector: search the company master data, then pick one or more. */
function RelationControl(props: FieldControlProps): React.ReactElement {
  const { field, value, disabled, onChange } = props;
  const selected = asRelations(value);
  const [keyword, setKeyword] = useState('');
  const [results, setResults] = useState<RelationItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  const runSearch = async (): Promise<void> => {
    const term = keyword.trim();
    if (!term) {
      setResults([]);
      setSearched(false);
      return;
    }
    setSearching(true);
    try {
      const found = await mockApi.searchRelations(field.relationType ?? 'company', term);
      setResults(found);
      setSearched(true);
    } finally {
      setSearching(false);
    }
  };

  const pick = (item: RelationItem): void => {
    if (selected.some((entry) => entry.id === item.id)) return;
    onChange([...selected, item]);
  };

  const remove = (id: string): void => {
    onChange(selected.filter((entry) => entry.id !== id));
  };

  return (
    <div className="sop-relation" data-testid={`relation-${field.key}`}>
      <div className="sop-relation__search">
        <Input
          value={keyword}
          disabled={disabled}
          placeholder="输入企业名称关键字"
          onChange={(next) => setKeyword(String(next))}
        />
        <Button size="small" variant="outline" disabled={disabled || searching} onClick={runSearch}>
          搜索
        </Button>
      </div>
      {selected.length > 0 && (
        <ul className="sop-relation__selected">
          {selected.map((item) => (
            <li key={item.id}>
              <span>{item.name}</span>
              {!disabled && (
                <Button
                  size="small"
                  variant="text"
                  theme="danger"
                  onClick={() => remove(item.id)}
                  aria-label={`移除 ${item.name}`}
                >
                  移除
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {searched && results.length === 0 && <p className="sop-field__hint">未找到匹配企业</p>}
      {results.length > 0 && (
        <ul className="sop-relation__results" data-testid={`relation-results-${field.key}`}>
          {results.map((item) => (
            <li key={item.id}>
              <button type="button" disabled={disabled} onClick={() => pick(item)}>
                <strong>{item.name}</strong>
                {item.extra && <span>{item.extra}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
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
  const { field, value, disabled, onChange } = props;

  switch (field.type) {
    case 'text':
      return (
        <Input
          value={asText(value)}
          disabled={disabled}
          placeholder={field.placeholder}
          onChange={(next) => onChange(String(next))}
        />
      );
    case 'textarea':
      return (
        <Textarea
          value={asText(value)}
          disabled={disabled}
          placeholder={field.placeholder}
          autosize={{ minRows: 2, maxRows: 4 }}
          onChange={(next) => onChange(String(next))}
        />
      );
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
      return <RelationControl {...props} />;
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
