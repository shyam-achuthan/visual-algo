// Broker configurations for different Indian brokers

export const BROKERS = {
  ZERODHA: {
    name: 'Zerodha Kite Connect',
    apiUrl: 'https://api.kite.trade',
    loginUrl: 'https://kite.zerodha.com/connect/login',
    exchanges: ['NSE', 'BSE', 'NFO', 'CDS', 'MCX'],
    orderTypes: ['MARKET', 'LIMIT', 'SL', 'SL-M'],
    products: ['CNC', 'MIS', 'NRML']
  },
  UPSTOX: {
    name: 'Upstox Pro API',
    apiUrl: 'https://api.upstox.com/v2',
    loginUrl: 'https://api.upstox.com/v2/login/authorization/dialog',
    exchanges: ['NSE', 'BSE', 'NFO', 'CDS', 'MCX'],
    orderTypes: ['MARKET', 'LIMIT', 'SL', 'SL-M'],
    products: ['D', 'I']
  },
  ANGEL_ONE: {
    name: 'Angel One SmartAPI',
    apiUrl: 'https://apiconnect.angelbroking.com',
    exchanges: ['NSE', 'BSE', 'NFO', 'CDS', 'MCX'],
    orderTypes: ['MARKET', 'LIMIT', 'STOPLOSS_LIMIT', 'STOPLOSS_MARKET'],
    products: ['DELIVERY', 'INTRADAY', 'MARGIN']
  }
};

export const DEFAULT_BROKER = 'ZERODHA';

// Exchange suffixes for different brokers
export const EXCHANGE_SUFFIXES = {
  NSE: '.NSE',
  BSE: '.BSE',
  NFO: '.NFO',
  CDS: '.CDS',
  MCX: '.MCX'
};

// Common Indian stock symbols
export const POPULAR_SYMBOLS = [
  'RELIANCE',
  'TCS',
  'HDFCBANK',
  'INFY',
  'ICICIBANK',
  'HINDUNILVR',
  'ITC',
  'SBIN',
  'BHARTIARTL',
  'KOTAKBANK',
  'LT',
  'AXISBANK',
  'ASIANPAINT',
  'MARUTI',
  'TITAN'
];
