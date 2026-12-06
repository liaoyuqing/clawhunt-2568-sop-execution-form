import type React from 'react';
import { useState } from 'react';
import { StepExecutionPage } from './pages/StepExecutionPage';
import type { ExecutionScene } from './pages/StepExecutionPage';
import { TemplateEditorPreview } from './preview/TemplateEditorPreview';

type Tab = 'execution' | 'preview';

const SCENES: ExecutionScene[] = ['default', 'error', 'skip', 'block', 'blocked', 'relation'];

function resolveScene(value: string | null): ExecutionScene | 'preview' {
  if (value === 'preview') return 'preview';
  if (value && (SCENES as string[]).includes(value)) return value as ExecutionScene;
  return 'default';
}

export function App(): React.ReactElement {
  const params = new URLSearchParams(window.location.search);
  const scene = resolveScene(params.get('scene'));
  const [tab, setTab] = useState<Tab>(scene === 'preview' ? 'preview' : 'execution');

  return (
    <div className="app">
      <nav className="app__nav">
        <strong className="app__brand">会员空间 SOP 工作台</strong>
        <div className="app__tabs">
          <button
            type="button"
            className={`app__tab${tab === 'execution' ? ' app__tab--active' : ''}`}
            onClick={() => setTab('execution')}
          >
            步骤执行
          </button>
          <button
            type="button"
            className={`app__tab${tab === 'preview' ? ' app__tab--active' : ''}`}
            onClick={() => setTab('preview')}
          >
            模板编辑器预览
          </button>
        </div>
        <span className="app__env">接口：本地 mock</span>
      </nav>
      <main className="app__main">
        {tab === 'execution' ? (
          <StepExecutionPage scene={scene === 'preview' ? 'default' : scene} />
        ) : (
          <TemplateEditorPreview />
        )}
      </main>
    </div>
  );
}
