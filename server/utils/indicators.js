// Technical indicator calculations using technicalindicators library
import { RSI, MACD, EMA, SMA, BollingerBands, ATR, Stochastic } from 'technicalindicators';

/**
 * Calculate RSI (Relative Strength Index)
 */
export const calculateRSI = (prices, period = 14) => {
  const rsiInput = {
    values: prices,
    period: period
  };
  const rsiValues = RSI.calculate(rsiInput);
  return rsiValues[rsiValues.length - 1] || 50;
};

/**
 * Calculate MACD (Moving Average Convergence Divergence)
 */
export const calculateMACD = (prices) => {
  const macdInput = {
    values: prices,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false
  };
  const macdValues = MACD.calculate(macdInput);
  const latest = macdValues[macdValues.length - 1];
  
  if (!latest) return { macd: 0, signal: 0, histogram: 0, trend: 'neutral' };
  
  const trend = latest.MACD > latest.signal ? 'bullish' : 'bearish';
  const crossover = macdValues.length > 1 && 
    macdValues[macdValues.length - 2].MACD < macdValues[macdValues.length - 2].signal &&
    latest.MACD > latest.signal ? 'bullish_cross' : 
    macdValues[macdValues.length - 2].MACD > macdValues[macdValues.length - 2].signal &&
    latest.MACD < latest.signal ? 'bearish_cross' : 'none';
  
  return {
    macd: latest.MACD,
    signal: latest.signal,
    histogram: latest.histogram,
    trend,
    crossover
  };
};

/**
 * Calculate EMA (Exponential Moving Average)
 */
export const calculateEMA = (prices, period = 20) => {
  const emaInput = {
    values: prices,
    period: period
  };
  const emaValues = EMA.calculate(emaInput);
  return emaValues[emaValues.length - 1] || prices[prices.length - 1];
};

/**
 * Calculate SMA (Simple Moving Average)
 */
export const calculateSMA = (prices, period = 20) => {
  const smaInput = {
    values: prices,
    period: period
  };
  const smaValues = SMA.calculate(smaInput);
  return smaValues[smaValues.length - 1] || prices[prices.length - 1];
};

/**
 * Calculate Bollinger Bands
 */
export const calculateBollingerBands = (prices, period = 20, stdDev = 2) => {
  const bbInput = {
    values: prices,
    period: period,
    stdDev: stdDev
  };
  const bbValues = BollingerBands.calculate(bbInput);
  const latest = bbValues[bbValues.length - 1];
  
  if (!latest) {
    const currentPrice = prices[prices.length - 1];
    return { upper: currentPrice * 1.02, middle: currentPrice, lower: currentPrice * 0.98 };
  }
  
  return {
    upper: latest.upper,
    middle: latest.middle,
    lower: latest.lower
  };
};

/**
 * Calculate ATR (Average True Range)
 */
export const calculateATR = (high, low, close, period = 14) => {
  const atrInput = {
    high: high,
    low: low,
    close: close,
    period: period
  };
  const atrValues = ATR.calculate(atrInput);
  return atrValues[atrValues.length - 1] || 0;
};

/**
 * Calculate Stochastic Oscillator
 */
export const calculateStochastic = (high, low, close, period = 14, signalPeriod = 3) => {
  const stochInput = {
    high: high,
    low: low,
    close: close,
    period: period,
    signalPeriod: signalPeriod
  };
  const stochValues = Stochastic.calculate(stochInput);
  const latest = stochValues[stochValues.length - 1];
  
  if (!latest) return { k: 50, d: 50 };
  
  return {
    k: latest.k,
    d: latest.d
  };
};

/**
 * Detect price trend based on moving averages
 */
export const detectTrend = (prices) => {
  const ema20 = calculateEMA(prices, 20);
  const ema50 = calculateEMA(prices, 50);
  const currentPrice = prices[prices.length - 1];
  
  if (currentPrice > ema20 && ema20 > ema50) return 'strong_uptrend';
  if (currentPrice > ema20) return 'uptrend';
  if (currentPrice < ema20 && ema20 < ema50) return 'strong_downtrend';
  if (currentPrice < ema20) return 'downtrend';
  return 'sideways';
};

/**
 * Calculate volume analysis
 */
export const analyzeVolume = (volumes) => {
  const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
  const currentVolume = volumes[volumes.length - 1];
  const volumeRatio = currentVolume / avgVolume;
  
  return {
    current: currentVolume,
    average: avgVolume,
    ratio: volumeRatio,
    status: volumeRatio > 1.5 ? 'high' : volumeRatio < 0.5 ? 'low' : 'normal'
  };
};
