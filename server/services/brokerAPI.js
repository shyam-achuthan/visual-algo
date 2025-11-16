import { KiteConnect } from 'kiteconnect';
import { validateOrder, isKillSwitchActive } from '../utils/riskManager.js';

let kite = null;
let isConnected = false;

/**
 * Initialize Kite Connect (Zerodha)
 */
export const initKiteConnect = () => {
  try {
    const apiKey = process.env.BROKER_API_KEY;
    
    if (!apiKey || apiKey === 'your_broker_api_key_here') {
      console.warn('⚠️ Broker API key not configured. Running in paper trading mode.');
      return null;
    }

    kite = new KiteConnect({
      api_key: apiKey
    });

    console.log('✅ Kite Connect initialized');
    return kite;
  } catch (error) {
    console.error('Error initializing Kite Connect:', error);
    return null;
  }
};

/**
 * Get login URL for Kite Connect
 */
export const getLoginUrl = () => {
  if (!kite) {
    initKiteConnect();
  }
  
  if (!kite) {
    throw new Error('Broker API not configured');
  }

  return kite.getLoginURL();
};

/**
 * Generate access token after login
 */
export const generateAccessToken = async (requestToken) => {
  try {
    if (!kite) {
      throw new Error('Kite Connect not initialized');
    }

    const apiSecret = process.env.BROKER_API_SECRET;
    const response = await kite.generateSession(requestToken, apiSecret);
    
    kite.setAccessToken(response.access_token);
    isConnected = true;

    return {
      accessToken: response.access_token,
      userId: response.user_id,
      userName: response.user_name
    };
  } catch (error) {
    console.error('Error generating access token:', error);
    throw error;
  }
};

/**
 * Place order (with paper trading support)
 */
export const placeOrder = async (orderParams) => {
  try {
    // Check kill switch
    if (isKillSwitchActive()) {
      throw new Error('Kill switch is active. Order blocked.');
    }

    // Validate order
    const validation = validateOrder(
      orderParams,
      orderParams.price,
      parseFloat(process.env.DEFAULT_CAPITAL)
    );

    if (!validation.valid) {
      throw new Error(`Order validation failed: ${validation.errors.join(', ')}`);
    }

    // Paper trading mode
    if (process.env.PAPER_TRADING === 'true') {
      console.log('📝 Paper Trading Order:', orderParams);
      
      return {
        orderId: `PAPER_${Date.now()}`,
        status: 'COMPLETE',
        message: 'Paper trading order executed',
        paperTrading: true,
        ...orderParams
      };
    }

    // Real order execution
    if (!kite || !isConnected) {
      throw new Error('Broker not connected. Please authenticate first.');
    }

    const order = await kite.placeOrder('regular', {
      exchange: orderParams.exchange || 'NSE',
      tradingsymbol: orderParams.symbol,
      transaction_type: orderParams.action, // BUY or SELL
      quantity: orderParams.quantity,
      product: orderParams.product || 'MIS', // MIS for intraday
      order_type: orderParams.orderType || 'MARKET',
      price: orderParams.orderType === 'LIMIT' ? orderParams.price : undefined,
      trigger_price: orderParams.triggerPrice || undefined,
      validity: 'DAY'
    });

    return {
      orderId: order.order_id,
      status: 'PENDING',
      message: 'Order placed successfully',
      paperTrading: false,
      ...orderParams
    };
  } catch (error) {
    console.error('Error placing order:', error);
    throw error;
  }
};

/**
 * Get order status
 */
export const getOrderStatus = async (orderId) => {
  try {
    if (process.env.PAPER_TRADING === 'true') {
      return {
        orderId,
        status: 'COMPLETE',
        paperTrading: true
      };
    }

    if (!kite || !isConnected) {
      throw new Error('Broker not connected');
    }

    const orders = await kite.getOrders();
    const order = orders.find(o => o.order_id === orderId);

    return order || { orderId, status: 'NOT_FOUND' };
  } catch (error) {
    console.error('Error getting order status:', error);
    throw error;
  }
};

/**
 * Get positions
 */
export const getPositions = async () => {
  try {
    if (process.env.PAPER_TRADING === 'true') {
      return {
        net: [],
        day: [],
        paperTrading: true
      };
    }

    if (!kite || !isConnected) {
      throw new Error('Broker not connected');
    }

    const positions = await kite.getPositions();
    return positions;
  } catch (error) {
    console.error('Error getting positions:', error);
    throw error;
  }
};

/**
 * Get holdings
 */
export const getHoldings = async () => {
  try {
    if (process.env.PAPER_TRADING === 'true') {
      return {
        holdings: [],
        paperTrading: true
      };
    }

    if (!kite || !isConnected) {
      throw new Error('Broker not connected');
    }

    const holdings = await kite.getHoldings();
    return holdings;
  } catch (error) {
    console.error('Error getting holdings:', error);
    throw error;
  }
};

/**
 * Cancel order
 */
export const cancelOrder = async (orderId, variety = 'regular') => {
  try {
    if (process.env.PAPER_TRADING === 'true') {
      return {
        orderId,
        status: 'CANCELLED',
        paperTrading: true
      };
    }

    if (!kite || !isConnected) {
      throw new Error('Broker not connected');
    }

    const result = await kite.cancelOrder(variety, orderId);
    return result;
  } catch (error) {
    console.error('Error cancelling order:', error);
    throw error;
  }
};

/**
 * Get quote (current market price)
 */
export const getQuote = async (symbols) => {
  try {
    if (process.env.PAPER_TRADING === 'true') {
      // Return mock data for paper trading
      const mockQuotes = {};
      symbols.forEach(symbol => {
        mockQuotes[symbol] = {
          last_price: 2500 + Math.random() * 100,
          volume: 1000000,
          change: Math.random() * 10 - 5
        };
      });
      return { quotes: mockQuotes, paperTrading: true };
    }

    if (!kite || !isConnected) {
      throw new Error('Broker not connected');
    }

    const quotes = await kite.getQuote(symbols);
    return { quotes, paperTrading: false };
  } catch (error) {
    console.error('Error getting quote:', error);
    throw error;
  }
};

/**
 * Check connection status
 */
export const getConnectionStatus = () => {
  return {
    connected: isConnected,
    paperTrading: process.env.PAPER_TRADING === 'true',
    broker: 'Zerodha Kite Connect'
  };
};

// Initialize on module load
initKiteConnect();
