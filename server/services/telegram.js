import TelegramBot from 'node-telegram-bot-api';
import { isKillSwitchActive, toggleKillSwitch, getDailyPnL } from '../utils/riskManager.js';
import { getPositions, getConnectionStatus } from './brokerAPI.js';

let bot = null;
let chatId = null;

/**
 * Initialize Telegram bot
 */
export const initTelegramBot = () => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || token === 'your_telegram_bot_token_here') {
    console.warn('⚠️ Telegram bot token not configured. Bot disabled.');
    return null;
  }

  try {
    bot = new TelegramBot(token, { polling: true });

    // Command: /start
    bot.onText(/\/start/, (msg) => {
      const welcomeMessage = `
🤖 *AI Trading Bot Activated*

Available Commands:
/signal - Get latest AI signal
/kill - Activate kill switch (stop all trading)
/resume - Deactivate kill switch
/status - System status
/positions - Current positions
/pnl - Today's P&L
/help - Show this message

⚠️ *Paper Trading Mode: ${process.env.PAPER_TRADING === 'true' ? 'ON' : 'OFF'}*
      `;
      bot.sendMessage(msg.chat.id, welcomeMessage, { parse_mode: 'Markdown' });
    });

    // Command: /help
    bot.onText(/\/help/, (msg) => {
      bot.sendMessage(msg.chat.id, 'Use /start to see all available commands', { parse_mode: 'Markdown' });
    });

    // Command: /kill
    bot.onText(/\/kill/, (msg) => {
      const success = toggleKillSwitch(true);
      if (success) {
        bot.sendMessage(
          msg.chat.id,
          '🛑 *KILL SWITCH ACTIVATED*\n\nAll trading operations are now blocked.',
          { parse_mode: 'Markdown' }
        );
      } else {
        bot.sendMessage(msg.chat.id, '❌ Failed to activate kill switch');
      }
    });

    // Command: /resume
    bot.onText(/\/resume/, (msg) => {
      const success = toggleKillSwitch(false);
      if (success) {
        bot.sendMessage(
          msg.chat.id,
          '✅ *KILL SWITCH DEACTIVATED*\n\nTrading operations resumed.',
          { parse_mode: 'Markdown' }
        );
      } else {
        bot.sendMessage(msg.chat.id, '❌ Failed to deactivate kill switch');
      }
    });

    // Command: /status
    bot.onText(/\/status/, async (msg) => {
      const killSwitch = isKillSwitchActive();
      const brokerStatus = getConnectionStatus();
      const pnl = getDailyPnL();

      const statusMessage = `
📊 *System Status*

🔌 Broker: ${brokerStatus.connected ? '✅ Connected' : '❌ Disconnected'}
📝 Paper Trading: ${brokerStatus.paperTrading ? '✅ ON' : '❌ OFF'}
🛑 Kill Switch: ${killSwitch ? '🔴 ACTIVE' : '🟢 INACTIVE'}

💰 *Today's Performance*
P&L: ₹${pnl.pnl.toFixed(2)}
Trades: ${pnl.trades}

⏰ Last Updated: ${new Date().toLocaleString()}
      `;
      bot.sendMessage(msg.chat.id, statusMessage, { parse_mode: 'Markdown' });
    });

    // Command: /positions
    bot.onText(/\/positions/, async (msg) => {
      try {
        const positions = await getPositions();
        
        if (positions.paperTrading) {
          bot.sendMessage(msg.chat.id, '📝 Paper Trading Mode - No real positions');
          return;
        }

        if (!positions.net || positions.net.length === 0) {
          bot.sendMessage(msg.chat.id, '📊 No open positions');
          return;
        }

        let message = '📊 *Current Positions*\n\n';
        positions.net.forEach(pos => {
          message += `${pos.tradingsymbol}\n`;
          message += `Qty: ${pos.quantity} | P&L: ₹${pos.pnl.toFixed(2)}\n\n`;
        });

        bot.sendMessage(msg.chat.id, message, { parse_mode: 'Markdown' });
      } catch (error) {
        bot.sendMessage(msg.chat.id, '❌ Error fetching positions: ' + error.message);
      }
    });

    // Command: /pnl
    bot.onText(/\/pnl/, (msg) => {
      const pnl = getDailyPnL();
      
      const pnlMessage = `
💰 *Today's P&L Report*

Total P&L: ₹${pnl.pnl.toFixed(2)}
Total Trades: ${pnl.trades}

${pnl.trades > 0 ? '📈 Recent Trades:\n' + pnl.details.slice(-5).map(t => 
  `${t.pnl > 0 ? '✅' : '❌'} ₹${t.pnl.toFixed(2)} - ${new Date(t.timestamp).toLocaleTimeString()}`
).join('\n') : 'No trades today'}
      `;
      bot.sendMessage(msg.chat.id, pnlMessage, { parse_mode: 'Markdown' });
    });

    console.log('✅ Telegram bot started');
    return bot;
  } catch (error) {
    console.error('Error initializing Telegram bot:', error);
    return null;
  }
};

/**
 * Send signal alert to Telegram
 */
export const sendSignalAlert = (signal) => {
  if (!bot || !chatId) return;

  const emoji = signal.action === 'BUY' ? '🟢' : signal.action === 'SELL' ? '🔴' : '⚪';
  
  const message = `
${emoji} *${signal.action} SIGNAL* ${emoji}

📊 Symbol: ${signal.symbol}
💰 Price: ₹${signal.currentPrice}
🎯 Confidence: ${signal.confidence}%

📍 Entry Zone: ₹${signal.entry.min} - ₹${signal.entry.max}
🛑 Stop Loss: ₹${signal.stopLoss}
🎯 Targets:
   T1: ₹${signal.targets.t1}
   T2: ₹${signal.targets.t2}
   T3: ₹${signal.targets.t3}

📊 Risk:Reward = 1:${signal.riskReward}

📈 Indicators:
RSI: ${signal.indicators.rsi}
MACD: ${signal.indicators.macd.trend}
Trend: ${signal.indicators.trend}

⏰ ${new Date(signal.timestamp).toLocaleString()}
  `;

  bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
};

/**
 * Send order execution alert
 */
export const sendOrderAlert = (order) => {
  if (!bot || !chatId) return;

  const emoji = order.action === 'BUY' ? '🟢' : '🔴';
  
  const message = `
${emoji} *ORDER ${order.status}* ${emoji}

Symbol: ${order.symbol}
Action: ${order.action}
Quantity: ${order.quantity}
Price: ₹${order.price}

Order ID: ${order.orderId}
${order.paperTrading ? '📝 Paper Trading' : '💰 Live Trading'}

⏰ ${new Date().toLocaleString()}
  `;

  bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
};

/**
 * Send kill switch alert
 */
export const sendKillSwitchAlert = (reason) => {
  if (!bot || !chatId) return;

  const message = `
🛑 *KILL SWITCH ACTIVATED* 🛑

Reason: ${reason}

All trading operations have been stopped.
Use /resume to reactivate.

⏰ ${new Date().toLocaleString()}
  `;

  bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
};

/**
 * Send custom message
 */
export const sendMessage = (text) => {
  if (!bot || !chatId) return;
  bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
};

export { bot };
