import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCriptoListInfo } from '../api/coins';
import { useTransactionStore } from '../store/transactions';
import { SearchItemType } from '../types';
import { convertTransactionsToPortfolio } from '../utils';

const REFRESH_MS = 2 * 60_000; // igual que el resto de la web

export interface Position {
    coin: SearchItemType;
    amount: number;
    /** Precio medio de compra (coste medio). */
    averagePrice: number;
    /** Coste de lo que se mantiene. */
    invested: number;
    /** Precio actual (o el último conocido). */
    price: number;
    value: number;
    /** Beneficio/pérdida no realizado. */
    pnl: number;
    pnlPct: number | null;
    change24h: number | null;
    /** Peso en la cartera (%). */
    share: number;
}

export interface PortfolioTotals {
    value: number;
    invested: number;
    pnl: number;
    pnlPct: number | null;
    /** Variación del valor de la cartera en 24 h ($ y %). */
    change24h: number;
    change24hPct: number | null;
}

/**
 * Posiciones de la cartera: se calculan al momento a partir de las transacciones (coste medio)
 * y se valoran con los precios en vivo, que se refrescan cada 2 min (pausado con la pestaña oculta).
 * Mientras llegan los precios se usa el último precio guardado, así la cartera nunca aparece vacía.
 */
export function usePortfolio() {
    const { transactions } = useTransactionStore();
    const holdings = useMemo(() => convertTransactionsToPortfolio(transactions), [transactions]);
    const ids = useMemo(() => holdings.map((h) => Number(h.coin.id)).filter((id) => !isNaN(id)).sort((a, b) => a - b), [holdings]);

    const { data: quotes, isFetching } = useQuery({
        queryKey: ['portfolio-quotes', ids.join(',')],
        queryFn: () => getCriptoListInfo(ids),
        enabled: ids.length > 0,
        staleTime: REFRESH_MS - 5_000,
        refetchInterval: REFRESH_MS,
        refetchIntervalInBackground: false,
        placeholderData: (previous) => previous,
        retry: 1,
    });

    return useMemo(() => {
        const byId = new Map((quotes ?? []).map((q) => [q.id, q]));

        const raw = holdings.map((h) => {
            const live = byId.get(Number(h.coin.id));
            const usd = live?.quote.USD ?? h.coin.quotes?.USD;
            const price = usd?.price ?? 0;
            const value = h.amount * price;
            const pnl = value - h.totalInvested;
            return {
                coin: live ? { ...h.coin, quotes: live.quote } : h.coin,
                amount: h.amount,
                averagePrice: h.averagePrice,
                invested: h.totalInvested,
                price,
                value,
                pnl,
                pnlPct: h.totalInvested > 0 ? (pnl / h.totalInvested) * 100 : null,
                change24h: usd?.percent_change_24h ?? null,
            };
        });

        const value = raw.reduce((s, p) => s + p.value, 0);
        const invested = raw.reduce((s, p) => s + p.invested, 0);
        // Valor hace 24 h de cada posición: valor / (1 + cambio%)
        const value24hAgo = raw.reduce((s, p) => s + (p.change24h !== null ? p.value / (1 + p.change24h / 100) : p.value), 0);

        const positions: Position[] = raw
            .map((p) => ({ ...p, share: value > 0 ? (p.value / value) * 100 : 0 }))
            .sort((a, b) => b.value - a.value);

        const totals: PortfolioTotals = {
            value,
            invested,
            pnl: value - invested,
            pnlPct: invested > 0 ? ((value - invested) / invested) * 100 : null,
            change24h: value - value24hAgo,
            change24hPct: value24hAgo > 0 ? ((value - value24hAgo) / value24hAgo) * 100 : null,
        };

        return { positions, totals, isUpdating: isFetching, hasTransactions: transactions.length > 0 };
    }, [holdings, quotes, isFetching, transactions.length]);
}
