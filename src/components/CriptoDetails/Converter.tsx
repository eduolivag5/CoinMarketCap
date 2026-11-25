import { useEffect, useState } from 'react';
import { HiArrowsUpDown } from 'react-icons/hi2';

interface ConverterProps {
    symbol: string;
    price: number | null;
    logo: string;
}

/** Quita ceros sobrantes: 0.012300 → 0.0123 */
const trim = (value: number, decimals: number) => String(Number(value.toFixed(decimals)));

/** Campo del conversor: importe a la izquierda, moneda (logo + símbolo) a la derecha. */
function AmountField({ id, value, onChange, logo, symbol }: {
    id: string;
    value: string;
    onChange: (value: string) => void;
    logo: string;
    symbol: string;
}) {
    return (
        <label
            htmlFor={id}
            className="flex cursor-text items-center gap-3 rounded-2xl bg-secondary/40 px-4 py-3 transition-colors focus-within:bg-secondary/60"
        >
            <input
                id={id}
                type="number"
                inputMode="decimal"
                min="0"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="0"
                className="min-w-0 flex-1 bg-transparent text-lg font-bold tabular-nums outline-none placeholder:text-text/30
                    [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <span className="flex shrink-0 items-center gap-2 text-sm font-semibold">
                <img decoding="async" src={logo} alt="" className="h-6 w-6 rounded-full" />
                {symbol}
            </span>
        </label>
    );
}

/** Conversor entre la moneda y USDT. Se recalcula si el precio se actualiza. */
export default function Converter({ symbol, price, logo }: ConverterProps) {
    const [usdValue, setUsdValue] = useState('100');
    const [tokenValue, setTokenValue] = useState('');

    // Al cargar o cuando el precio cambia, la cantidad en dólares manda
    useEffect(() => {
        const usd = parseFloat(usdValue);
        if (price && !isNaN(usd)) setTokenValue(trim(usd / price, 8));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [price]);

    const onUsdChange = (value: string) => {
        setUsdValue(value);
        const usd = parseFloat(value);
        setTokenValue(price && !isNaN(usd) ? trim(usd / price, 8) : '');
    };

    const onTokenChange = (value: string) => {
        setTokenValue(value);
        const tokens = parseFloat(value);
        setUsdValue(price && !isNaN(tokens) ? trim(tokens * price, 2) : '');
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Conversor</h2>
                {price !== null && (
                    <span className="text-[11px] font-medium tabular-nums text-text/50">
                        1 {symbol} = {trim(price, price >= 1 ? 2 : 8)} USDT
                    </span>
                )}
            </div>

            <div className="relative flex flex-col gap-2">
                <AmountField id="convert-token" value={tokenValue} onChange={onTokenChange} logo={logo} symbol={symbol} />

                {/* Icono de intercambio entre los dos campos (decorativo) */}
                <span className="absolute left-1/2 top-1/2 z-10 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-background bg-secondary text-text/60" aria-hidden>
                    <HiArrowsUpDown className="h-3.5 w-3.5" />
                </span>

                <AmountField id="convert-usd" value={usdValue} onChange={onUsdChange} logo="/tether.svg" symbol="USDT" />
            </div>
        </div>
    );
}
