import {
  calculateRSI,
  calculateMACD,
  calculateEMA,
  calculateBollingerBands,
  calculateATR,
  detectTrend,
  analyzeVolume
} from '../utils/indicators.js';
import {
  calculateStopLoss,
  calculateTargets,
  calculateRiskReward
} from '../utils/riskManager.js';

/**
 * Generate AI trading signal based on multiple indicators
 */
export const generateSignal = (marketData) => {
  try {
    // Extract price and volume data
    const closes = marketData.map(d => d.close);
    const highs = marketData.map(d => d.high);
    const lows = marketData.map(d => d.low);
    const volumes = marketData.map(d => d.volume);
    const currentPrice = closes[closes.length - 1];

    // Calculate indicators
    const rsi = calculateRSI(closes, 14);
    const macd = calculateMACD(closes);
    const ema20 = calculateEMA(closes, 20);
    const ema50 = calculateEMA(closes, 50);
    const bb = calculateBollingerBands(closes, 20, 2);
    const atr = calculateATR(highs, lows, closes, 14);
    const trend = detectTrend(closes);
    const volumeAnalysis = analyzeVolume(volumes);

    // Scoring system (0-100)
    let bullishScore = 0;
    let bearishScore = 0;

    // RSI Analysis (20 points)
    if (rsi < 30) bullishScore += 20; // Oversold
    else if (rsi < 40) bullishScore += 10;
    else if (rsi > 70) bearishScore += 20; // Overbought
    else if (rsi > 60) bearishScore += 10;

    // MACD Analysis (25 points)
    if (macd.crossover === 'bullish_cross') bullishScore += 25;
    else if (macd.crossover === 'bearish_cross') bearishScore += 25;
    else if (macd.trend === 'bullish') bullishScore += 15;
    else if (macd.trend === 'bearish') bearishScore += 15;

    // EMA Analysis (20 points)
    if (currentPrice > ema20 && ema20 > ema50) bullishScore += 20;
    else if (currentPrice > ema20) bullishScore += 10;
    else if (currentPrice < ema20 && ema20 < ema50) bearishScore += 20;
    else if (currentPrice < ema20) bearishScore += 10;

    // Bollinger Bands Analysis (15 points)
    if (currentPrice < bb.lower) bullishScore += 15; // Price near lower band
    else if (currentPrice > bb.upper) bearishScore += 15; // Price near upper band

    // Trend Analysis (10 points)
    if (trend === 'strong_uptrend') bullishScore += 10;
    else if (trend === 'uptrend') bullishScore += 5;
    else if (trend === 'strong_downtrend') bearishScore += 10;
    else if (trend === 'downtrend') bearishScore += 5;

    // Volume Analysis (10 points)
    if (volumeAnalysis.status === 'high') {
      if (bullishScore > bearishScore) bullishScore += 10;
      else bearishScore += 10;
    }

    // Determine action and confidence
    let action = 'HOLD';
    let confidence = 0;

    if (bullishScore > bearishScore && bullishScore >= 50) {
      action = 'BUY';
      confidence = Math.min(bullishScore, 100);
    } else if (bearishScore > bullishScore && bearishScore >= 50) {
      action = 'SELL';
      confidence = Math.min(bearishScore, 100);
    } else {
      confidence = 50 - Math.abs(bullishScore - bearishScore);
    }

    // Calculate entry zones, stop loss, and targets
    const stopLoss = calculateStopLoss(currentPrice, atr, 2, action);
    const targets = calculateTargets(currentPrice, stopLoss, 2);
    const riskReward = calculateRiskReward(currentPrice, stopLoss, targets.t1);

    // Entry zone (±1% from current price)
    const entryZone = {
      min: currentPrice * 0.99,
      max: currentPrice * 1.01
    };

    // Build signal object
    const signal = {
      symbol: marketData[0].symbol || 'UNKNOWN',
      action,
      confidence: Math.round(confidence),
      currentPrice: parseFloat(currentPrice.toFixed(2)),
      entry: {
        min: parseFloat(entryZone.min.toFixed(2)),
        max: parseFloat(entryZone.max.toFixed(2))
      },
      stopLoss: parseFloat(stopLoss.toFixed(2)),
      targets: {
        t1: parseFloat(targets.t1.toFixed(2)),
        t2: parseFloat(targets.t2.toFixed(2)),
        t3: parseFloat(targets.t3.toFixed(2))
      },
      riskReward: parseFloat(riskReward),
      indicators: {
        rsi: parseFloat(rsi.toFixed(2)),
        macd: {
          value: parseFloat(macd.macd.toFixed(2)),
          signal: parseFloat(macd.signal.toFixed(2)),
          histogram: parseFloat(macd.histogram.toFixed(2)),
          trend: macd.trend,
          crossover: macd.crossover
        },
        ema: {
          ema20: parseFloat(ema20.toFixed(2)),
          ema50: parseFloat(ema50.toFixed(2)),
          position: currentPrice > ema20 ? 'above_20' : 'below_20'
        },
        bollingerBands: {
          upper: parseFloat(bb.upper.toFixed(2)),
          middle: parseFloat(bb.middle.toFixed(2)),
          lower: parseFloat(bb.lower.toFixed(2))
        },
        atr: parseFloat(atr.toFixed(2)),
        trend,
        volume: volumeAnalysis
      },
      scores: {
        bullish: bullishScore,
        bearish: bearishScore
      },
      timestamp: new Date().toISOString()
    };

    return signal;
  } catch (error) {
    console.error('Error generating signal:', error);
    throw error;
  }
};

/**
 * Analyze multiple timeframes for confluence
 */
export const analyzeMultiTimeframe = (dailyData, weeklyData) => {
  const dailySignal = generateSignal(dailyData);
  const weeklySignal = generateSignal(weeklyData);

  // Check for confluence
  const confluence = dailySignal.action === weeklySignal.action;
  const combinedConfidence = confluence
    ? Math.min((dailySignal.confidence + weeklySignal.confidence) / 2 + 10, 100)
    : (dailySignal.confidence + weeklySignal.confidence) / 2 - 10;

  return {
    daily: dailySignal,
    weekly: weeklySignal,
    confluence,
    combinedConfidence: Math.round(combinedConfidence),
    recommendation: confluence ? dailySignal.action : 'HOLD'
  };
};

/**
 * Backtest signal accuracy (simplified)
 */
export const backtestSignal = (historicalData, lookbackPeriod = 30) => {
  const signals = [];
  const results = [];

  for (let i = lookbackPeriod; i < historicalData.length - 5; i++) {
    const dataSlice = historicalData.slice(i - lookbackPeriod, i);
    const signal = generateSignal(dataSlice);

    // Check if signal would have been profitable
    const futureData = historicalData.slice(i, i + 5);
    const entryPrice = signal.currentPrice;
    const stopLoss = signal.stopLoss;
    const target = signal.targets.t1;

    let outcome = 'neutral';
    for (const candle of futureData) {
      if (signal.action === 'BUY') {
        if (candle.low <= stopLoss) {
          outcome = 'loss';
          break;
        }
        if (candle.high >= target) {
          outcome = 'profit';
          break;
        }
      } else if (signal.action === 'SELL') {
        if (candle.high >= stopLoss) {
          outcome = 'loss';
          break;
        }
        if (candle.low <= target) {
          outcome = 'profit';
          break;
        }
      }
    }

    signals.push(signal);
    results.push(outcome);
  }

  const profits = results.filter(r => r === 'profit').length;
  const losses = results.filter(r => r === 'loss').length;
  const neutral = results.filter(r => r === 'neutral').length;

  return {
    totalSignals: signals.length,
    profitable: profits,
    losses: losses,
    neutral: neutral,
    winRate: signals.length > 0 ? ((profits / signals.length) * 100).toFixed(2) : 0,
    signals: signals.slice(-10) // Return last 10 signals
  };
};
