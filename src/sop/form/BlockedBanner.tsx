import type React from 'react';
import { Button } from 'tdesign-react';
import type { BlockedState } from '../../api/types';

export interface BlockedBannerProps {
  blocked: BlockedState;
  resolving?: boolean;
  onResolve: () => void;
}

export function BlockedBanner({ blocked, resolving = false, onResolve }: BlockedBannerProps): React.ReactElement {
  return (
    <section className="sop-blocked" data-testid="blocked-banner" role="status">
      <div className="sop-blocked__text">
        <h4 className="sop-blocked__title">步骤处于受阻状态</h4>
        <p className="sop-blocked__row">
          <span className="sop-blocked__key">受阻原因</span>
          <span data-testid="blocked-reason">{blocked.reason}</span>
        </p>
        <p className="sop-blocked__row">
          <span className="sop-blocked__key">预计解除日期</span>
          <span data-testid="blocked-date">{blocked.expectedResolveDate}</span>
        </p>
      </div>
      <Button
        theme="primary"
        variant="outline"
        loading={resolving}
        onClick={onResolve}
        data-testid="resolve-block"
      >
        解除受阻
      </Button>
    </section>
  );
}
