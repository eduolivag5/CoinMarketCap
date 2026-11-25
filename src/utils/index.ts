import { Transaction } from "../store/transactions";
import { PortfolioItem } from "../types";

export function formatNumber(number: number | string) {
  // Convertir el número a tipo numérico
  const numericValue = typeof number === 'string' ? parseFloat(number) : number;

  // Verificar si la conversión fue exitosa
  if (isNaN(numericValue)) {
    return number;  // Si la conversión falla, devuelve el valor original
  }

  // Formatear el número
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 20,
  }).format(numericValue);
}

export function formatBigNumber(number: number | string, decimals: number = 2): string {
  const numericValue = typeof number === 'string' ? parseFloat(number) : number;

  if (isNaN(numericValue)) {
    return String(number);
  }

  const absNum = Math.abs(numericValue);

  // Billones (Trillones escala corta / Billones)
  if (absNum >= 1.0e12) {
    return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(numericValue / 1.0e12)} T`;
  }
  // Miles de millones (Billones en español / Billions)
  if (absNum >= 1.0e9) {
    return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(numericValue / 1.0e9)} B`;
  }
  // Millones
  if (absNum >= 1.0e6) {
    return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(numericValue / 1.0e6)} M`;
  }
  // Miles
  if (absNum >= 1.0e3) {
    return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(numericValue / 1.0e3)} K`;
  }

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(numericValue);
}


/** Precio legible: 2 decimales si es ≥ 1 $, y hasta 6 cifras significativas si es menor (0.00001234). */
export function formatPrice(price: number | null | undefined): string {
  if (price === null || price === undefined || isNaN(price)) return '—';
  if (Math.abs(price) >= 1) {
    return `$${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(price)}`;
  }
  return `$${new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6 }).format(price)}`;
}

export function cutFirst8Digits(input: number | string): string {
  try {
    // Si el input es un número, conviértelo a string
    const inputString = typeof input === 'number' ? input.toString() : input;

    // Cortar los primeros 8 dígitos
    const cutString = inputString.slice(0, 8);

    return cutString;
  } catch {
    return input.toString();
  }
}

export function formatMarketCap(num: number) {
  if (num === null || num === undefined || isNaN(num)) return 'Invalid number';

  const suffixes = ['K', 'M', 'B', 'T'];
  const threshold = 1000;

  if (num < threshold) return num.toString(); // Si es menor a 1000, no abreviar

  let suffixIndex = -1;
  let reducedNum = num;

  // Reducir el número dividiéndolo por 1000 hasta encontrar el sufijo adecuado
  while (reducedNum >= threshold && suffixIndex < suffixes.length - 1) {
    reducedNum /= threshold;
    suffixIndex++;
  }

  // Redondear a 1 decimal y añadir el sufijo
  return `${reducedNum.toFixed(1)}${suffixes[suffixIndex]}`;
}

export function getCoordinates(value: number, radius: number = 87) {
  const angle = ((100 - value) / 100) * Math.PI; 
  const cx = 100 + radius * Math.cos(angle); 
  const cy = 95 - radius * Math.sin(angle); 

  return { cx, cy };
}


/**
 * Agrupa las transacciones por moneda en posiciones de cartera.
 * - Compras (cantidad > 0): suman cantidad y coste.
 * - Ventas (cantidad < 0): restan cantidad y reducen el coste al precio medio de compra
 *   (coste medio), de modo que vender no altera el precio medio de lo que queda.
 * - Las posiciones vendidas por completo no se incluyen.
 */
export function convertTransactionsToPortfolio(transactions: Transaction[]) {
  // Orden cronológico: el coste medio depende del orden de compras y ventas
  const ordered = transactions.map((t, i) => ({ t, i })).sort((a, b) => a.t.date.localeCompare(b.t.date) || a.i - b.i).map(({ t }) => t);
  const grouped: Record<string, PortfolioItem> = {};

  for (const transaction of ordered) {
      const coinId = transaction.coin.id;
      const current = grouped[coinId] ??= {
          coin: transaction.coin,
          amount: 0,
          averagePrice: 0,
          totalValue: 0,
          totalInvested: 0,
      };

      if (transaction.amount >= 0) {
          current.amount += transaction.amount;
          current.totalInvested += transaction.amount * transaction.price;
      } else {
          const sold = Math.min(-transaction.amount, current.amount);
          current.totalInvested -= sold * current.averagePrice;
          current.amount -= sold;
      }

      current.averagePrice = current.amount > 0 ? current.totalInvested / current.amount : 0;
      current.totalValue = current.amount * (transaction.coin.quotes?.USD?.price ?? 0);
  }

  // Fuera las posiciones cerradas (cantidad ~0 tras vender todo)
  return Object.values(grouped).filter((item) => item.amount > 1e-12);
}
/**
 * Los logos de CoinMarketCap existen en varios tamaños (64x64, 128x128, 200x200) con la misma URL
 * cambiando ese segmento. Devuelve un srcSet para que el navegador elija según la densidad de la pantalla
 * y el logo se vea nítido en pantallas retina. Si la URL no sigue ese formato, se usa tal cual.
 */
export function logoSrcSet(url: string) {
  if (!/\/\d+x\d+\//.test(url)) return undefined;
  const at = (size: number) => url.replace(/\/\d+x\d+\//, `/${size}x${size}/`);
  return `${at(64)} 1x, ${at(128)} 2x, ${at(200)} 3x`;
}

/** Importe en dólares con signo: «+$12.30», «−$4.10» (el signo menos tipográfico, no «$-4.10»). */
export function formatSignedUsd(value: number) {
  // Ganancias/pérdidas: siempre 2 decimales (formatPrice usaría hasta 6 cifras por debajo de 1 $)
  const rounded = Math.round(value * 100) / 100;
  const amount = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(rounded));
  return `${rounded > 0 ? "+" : rounded < 0 ? "−" : ""}$${amount}`;
}
