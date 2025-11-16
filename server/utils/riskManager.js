import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Check if kill switch is active
 */
export const isKillSwitchActive = () => {
  try {
    const killSignalPath = path.join(__dirname, '../../kill_signal.txt');
    const status = fs.readFileSync(killSignalPath, 'utf-8').trim();
    return status === 'ON';
  } catch (error) {
    console.error('Error reading kill switch:', error);
    return false;
  }
};

/**
 * Toggle kill switch
 */
export const toggleKillSwitch = (status) => {
  try {
    const killSignalPath = path.join(__dirname, '../../kill_signal.txt');
    fs.writeFileSync(killSignalPath, status ? 'ON' : 'OFF');
    return true;
  } catch (error) {
    console.error('Error toggling kill switch:', error);
    return false;
  }
};

/**
 * Calculate position size based on risk percentage
 */
export const calculatePositionSize = (capital, riskPercent, entryPrice, stopLoss) => {
  const riskAmount = capital * (riskPercent / 100);
  const riskPerShare = Math.abs(entryPrice - stopLoss);
  
  if (riskPerShare === 0) return 0;
  
  const quantity = Math.floor(riskAmount / riskPerShare);
  return quantity;
};

/**
 * Calculate stop loss based on ATR
 */
export const calculateStopLoss = (currentPrice, atr, multiplier = 2, action = 'BUY') => {
  if (action === 'BUY') {
    return currentPrice - (atr * multiplier);
  } else {
    return currentPrice + (atr * multiplier);
  }
};

/**
 * Calculate target prices based on risk-reward ratio
 */
export const calculateTargets = (entryPrice, stopLoss, riskRewardRatio = 2) => {
  const risk = Math.abs(entryPrice - stopLoss);
  const reward = risk * riskRewardRatio;
  
  if (entryPrice > stopLoss) {
    // Long position
    return {
      t1: entryPrice + reward,
      t2: entryPrice + (reward * 1.5),
      t3: entryPrice + (reward * 2)
    };
  } else {
    // Short position
    return {
      t1: entryPrice - reward,
      t2: entryPrice - (reward * 1.5),
      t3: entryPrice - (reward * 2)
    };
  }
};

/**
 * Validate order before execution
 */
export const validateOrder = (order, currentPrice, capital) => {
  const errors = [];
  
  // Check kill switch
  if (isKillSwitchActive()) {
    errors.push('Kill switch is active');
  }
  
  // Check required fields
  if (!order.symbol) errors.push('Symbol is required');
  if (!order.action) errors.push('Action (BUY/SELL) is required');
  if (!order.quantity || order.quantity <= 0) errors.push('Valid quantity is required');
  
  // Check price deviation (max 5% from current price for market orders)
  if (order.orderType === 'MARKET' && currentPrice) {
    const maxDeviation = currentPrice * 0.05;
    if (Math.abs(order.price - currentPrice) > maxDeviation) {
      errors.push('Price deviation too high from current market price');
    }
  }
  
  // Check capital requirement
  const orderValue = order.price * order.quantity;
  const maxPositionSize = capital * (parseFloat(process.env.MAX_POSITION_SIZE_PERCENT) / 100);
  
  if (orderValue > maxPositionSize) {
    errors.push(`Order value exceeds max position size (${process.env.MAX_POSITION_SIZE_PERCENT}% of capital)`);
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * Track daily P&L and check loss limit
 */
let dailyPnL = 0;
let dailyTrades = [];

export const updateDailyPnL = (pnl) => {
  dailyPnL += pnl;
  dailyTrades.push({
    pnl,
    timestamp: new Date().toISOString()
  });
  
  const capital = parseFloat(process.env.DEFAULT_CAPITAL);
  const lossLimit = capital * (parseFloat(process.env.DAILY_LOSS_LIMIT_PERCENT) / 100);
  
  if (dailyPnL < -lossLimit) {
    console.warn('⚠️ Daily loss limit reached! Activating kill switch...');
    toggleKillSwitch(true);
    return {
      limitReached: true,
      dailyPnL,
      lossLimit
    };
  }
  
  return {
    limitReached: false,
    dailyPnL,
    lossLimit
  };
};

export const getDailyPnL = () => {
  return {
    pnl: dailyPnL,
    trades: dailyTrades.length,
    details: dailyTrades
  };
};

export const resetDailyPnL = () => {
  dailyPnL = 0;
  dailyTrades = [];
};

/**
 * Calculate risk-reward ratio
 */
export const calculateRiskReward = (entryPrice, stopLoss, target) => {
  const risk = Math.abs(entryPrice - stopLoss);
  const reward = Math.abs(target - entryPrice);
  
  if (risk === 0) return 0;
  
  return (reward / risk).toFixed(2);
};
