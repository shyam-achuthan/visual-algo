import axios from 'axios';

const API_KEY = process.env.ALPHA_VANTAGE_API_KEY;
const BASE_URL = 'https://www.alphavantage.co/query';

/**
 * Fetch daily time series data for a symbol
 */
export const getDailyData = async (symbol, outputSize = 'compact') => {
  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'TIME_SERIES_DAILY',
        symbol: symbol,
        apikey: API_KEY,
        outputsize: outputSize // compact = 100 days, full = 20+ years
      }
    });

    if (response.data['Error Message']) {
      throw new Error('Invalid symbol or API error');
    }

    if (response.data['Note']) {
      throw new Error('API call frequency limit reached');
    }

    const timeSeries = response.data['Time Series (Daily)'];
    if (!timeSeries) {
      throw new Error('No data available');
    }

    // Convert to array format
    const data = Object.entries(timeSeries).map(([date, values]) => ({
      date,
      open: parseFloat(values['1. open']),
      high: parseFloat(values['2. high']),
      low: parseFloat(values['3. low']),
      close: parseFloat(values['4. close']),
      volume: parseInt(values['5. volume'])
    }));

    return data.reverse(); // Oldest to newest
  } catch (error) {
    console.error('Alpha Vantage API error:', error.message);
    throw error;
  }
};

/**
 * Fetch intraday data for a symbol
 */
export const getIntradayData = async (symbol, interval = '5min') => {
  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'TIME_SERIES_INTRADAY',
        symbol: symbol,
        interval: interval, // 1min, 5min, 15min, 30min, 60min
        apikey: API_KEY,
        outputsize: 'compact'
      }
    });

    if (response.data['Error Message']) {
      throw new Error('Invalid symbol or API error');
    }

    const timeSeries = response.data[`Time Series (${interval})`];
    if (!timeSeries) {
      throw new Error('No data available');
    }

    const data = Object.entries(timeSeries).map(([datetime, values]) => ({
      datetime,
      open: parseFloat(values['1. open']),
      high: parseFloat(values['2. high']),
      low: parseFloat(values['3. low']),
      close: parseFloat(values['4. close']),
      volume: parseInt(values['5. volume'])
    }));

    return data.reverse();
  } catch (error) {
    console.error('Alpha Vantage API error:', error.message);
    throw error;
  }
};

/**
 * Fetch quote data (current price)
 */
export const getQuote = async (symbol) => {
  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'GLOBAL_QUOTE',
        symbol: symbol,
        apikey: API_KEY
      }
    });

    const quote = response.data['Global Quote'];
    if (!quote || Object.keys(quote).length === 0) {
      throw new Error('No quote data available');
    }

    return {
      symbol: quote['01. symbol'],
      price: parseFloat(quote['05. price']),
      change: parseFloat(quote['09. change']),
      changePercent: quote['10. change percent'],
      volume: parseInt(quote['06. volume']),
      latestTradingDay: quote['07. latest trading day'],
      previousClose: parseFloat(quote['08. previous close']),
      open: parseFloat(quote['02. open']),
      high: parseFloat(quote['03. high']),
      low: parseFloat(quote['04. low'])
    };
  } catch (error) {
    console.error('Alpha Vantage API error:', error.message);
    throw error;
  }
};

/**
 * Search for symbols
 */
export const searchSymbols = async (keywords) => {
  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'SYMBOL_SEARCH',
        keywords: keywords,
        apikey: API_KEY
      }
    });

    const matches = response.data['bestMatches'];
    if (!matches) {
      return [];
    }

    return matches.map(match => ({
      symbol: match['1. symbol'],
      name: match['2. name'],
      type: match['3. type'],
      region: match['4. region'],
      currency: match['8. currency']
    }));
  } catch (error) {
    console.error('Alpha Vantage API error:', error.message);
    throw error;
  }
};

/**
 * Get technical indicator data (RSI)
 */
export const getRSI = async (symbol, interval = 'daily', timePeriod = 14) => {
  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'RSI',
        symbol: symbol,
        interval: interval,
        time_period: timePeriod,
        series_type: 'close',
        apikey: API_KEY
      }
    });

    const technicalAnalysis = response.data['Technical Analysis: RSI'];
    if (!technicalAnalysis) {
      throw new Error('No RSI data available');
    }

    const data = Object.entries(technicalAnalysis).map(([date, values]) => ({
      date,
      rsi: parseFloat(values['RSI'])
    }));

    return data.reverse();
  } catch (error) {
    console.error('Alpha Vantage API error:', error.message);
    throw error;
  }
};

/**
 * Get technical indicator data (MACD)
 */
export const getMACD = async (symbol, interval = 'daily') => {
  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'MACD',
        symbol: symbol,
        interval: interval,
        series_type: 'close',
        apikey: API_KEY
      }
    });

    const technicalAnalysis = response.data['Technical Analysis: MACD'];
    if (!technicalAnalysis) {
      throw new Error('No MACD data available');
    }

    const data = Object.entries(technicalAnalysis).map(([date, values]) => ({
      date,
      macd: parseFloat(values['MACD']),
      signal: parseFloat(values['MACD_Signal']),
      histogram: parseFloat(values['MACD_Hist'])
    }));

    return data.reverse();
  } catch (error) {
    console.error('Alpha Vantage API error:', error.message);
    throw error;
  }
};

/**
 * Format symbol for Indian stocks (add exchange suffix if needed)
 */
export const formatIndianSymbol = (symbol, exchange = 'NSE') => {
  // Alpha Vantage uses .BSE for Bombay Stock Exchange
  // For NSE, no suffix is typically needed
  if (exchange === 'BSE' && !symbol.includes('.BSE')) {
    return `${symbol}.BSE`;
  }
  return symbol;
};
