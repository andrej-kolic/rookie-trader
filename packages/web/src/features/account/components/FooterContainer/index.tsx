import React from 'react';
import { TabBar, Tabs, TabsContent } from '@repo/ui';
import { useBalances } from '../../use-balances';
import { useExecutions } from '../../use-executions';
import { AuthGuard } from '../../../../components/AuthGuard';
import { FooterTable } from './FooterTable';
import { LoadingRows } from './LoadingRows';
import { BALANCE_COLUMNS, ORDER_COLUMNS, TRADE_COLUMNS } from './columns';
import { footer } from './styles';

const TABS = [
  { id: 'balances', label: 'Balances' },
  { id: 'orders', label: 'Open orders' },
  { id: 'trades', label: 'Trades' },
] as const;

export function FooterContainer() {
  const balances = useBalances();
  const executions = useExecutions();
  const s = footer();

  return (
    <Tabs defaultValue={TABS[0].id} className={s.root()} render={<footer />}>
      <TabBar tabs={TABS} className={s.tabs()} />
      <div className={s.content()}>
        <AuthGuard
          loading={<LoadingRows label="Loading account" />}
          fallback={
            <div className={s.message()}>Please login to view your account</div>
          }
        >
          <TabsContent value="balances">
            <FooterTable
              columns={BALANCE_COLUMNS}
              rows={balances.balances}
              rowKey={(b) => b.asset}
              loading={balances.loading}
              loadingLabel="Loading balances"
              error={balances.error}
              emptyMessage="No balances"
            />
          </TabsContent>
          <TabsContent value="orders">
            <FooterTable
              columns={ORDER_COLUMNS}
              rows={executions.openOrders}
              rowKey={(o) => o.id}
              loading={executions.loading}
              loadingLabel="Loading open orders"
              error={executions.error}
              emptyMessage="No open orders"
            />
          </TabsContent>
          <TabsContent value="trades">
            <FooterTable
              columns={TRADE_COLUMNS}
              rows={executions.trades}
              rowKey={(t) => t.id}
              loading={executions.loading}
              loadingLabel="Loading trades"
              error={executions.error}
              emptyMessage="No trades"
            />
          </TabsContent>
        </AuthGuard>
      </div>
    </Tabs>
  );
}
