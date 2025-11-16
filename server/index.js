import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import http from 'http';

// Import routes
import signalsRouter from './routes/signals.js';
import brokerRouter from './routes/broker.js';
import killswitchRouter from './routes/killswitch.js';

// Import services
import { initTelegramBot } from './services/telegram.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/signals', signalsRouter);
app.use('/api/broker', brokerRouter);
app.use('/api/killswitch', killswitchRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    paperTrading: process.env.PAPER_TRADING === 'true'
  });
});

// Create HTTP server
const server = http.createServer(app);

// WebSocket server for real-time updates
const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  console.log('Client connected to WebSocket');
  
  ws.on('message', (message) => {
    console.log('Received:', message.toString());
  });

  ws.on('close', () => {
    console.log('Client disconnected from WebSocket');
  });
});

// Broadcast function for WebSocket
export const broadcast = (data) => {
  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // OPEN
      client.send(JSON.stringify(data));
    }
  });
};

// Initialize Telegram bot
if (process.env.TELEGRAM_BOT_TOKEN) {
  initTelegramBot();
  console.log('Telegram bot initialized');
}

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Trading server running on port ${PORT}`);
  console.log(`📊 Paper Trading: ${process.env.PAPER_TRADING === 'true' ? 'ENABLED' : 'DISABLED'}`);
  console.log(`🔌 WebSocket server ready`);
});

export { wss };
