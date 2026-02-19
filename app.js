// William Trading Portal - Real-time Data
const PORTAL_CONFIG = {
  refreshInterval: 5000, // 5 seconds
  apiEndpoint: 'https://api.polymarket.com',
  wsEndpoint: 'wss://ws.polymarket.com'
};

// Chart instance
let pnlChart = null;

// State
let positions = [];
let trades = [];
let signals = [];
let portfolio = {
  totalValue: 10000.00,
  dailyPnL: 0.00,
  openPositions: 0,
  winRate: 0
};

// Initialize
function init() {
  updateConnectionStatus('connecting');
  loadInitialData();
  startRealtimeUpdates();
  
  // Simulate initial data load
  setTimeout(() => {
    updateConnectionStatus('connected');
    showToast('Portail connecté — Données temps réel');
  }, 1000);
}

// Connection status
function updateConnectionStatus(status) {
  const dot = document.getElementById('ws-status');
  const text = document.getElementById('conn-text');
  
  dot.className = 'status-dot';
  
  switch(status) {
    case 'connected':
      dot.classList.add('connected');
      text.textContent = 'Temps réel';
      break;
    case 'connecting':
      text.textContent = 'Connexion...';
      break;
    case 'error':
      text.textContent = 'Déconnecté';
      break;
  }
}

// Load initial mock data
function loadInitialData() {
  // Simulate some initial data
  addSignal({
    market: 'BTC/USDT',
    signal: 'BUY',
    confidence: 0.85,
    reason: 'Tendance haussière + Sentiment positif Gemini',
    time: new Date()
  });
  
  updatePortfolio();
}

// Real-time updates
function startRealtimeUpdates() {
  // Refresh every 5 seconds
  setInterval(() => {
    updateTimestamp();
    simulateMarketUpdates();
  }, PORTAL_CONFIG.refreshInterval);
  
  updateTimestamp();
}

// Load real data from William Trading
async function loadRealData() {
  try {
    // Try to fetch from the data endpoint (william-trading will push here)
    const response = await fetch('data/trades.json?t=' + Date.now());
    if (response.ok) {
      const data = await response.json();
      trades = data.trades || [];
      portfolio = data.portfolio || portfolio;
      signals = data.signals || signals;
      
      renderTrades();
      updatePortfolio();
      renderSignals();
      updateChart();
    }
  } catch (e) {
    // Silent fail - will retry next poll
    console.log('Waiting for William Trading data...');
  }
}

// Real-time updates
function startRealtimeUpdates() {
  // Load real data every 5 seconds
  setInterval(() => {
    updateTimestamp();
    loadRealData();
  }, PORTAL_CONFIG.refreshInterval);
  
  updateTimestamp();
  loadRealData();
  initChart();
}

// Add new signal
function addSignal(signalData) {
  signals.unshift(signalData);
  if (signals.length > 10) signals.pop();
  
  renderSignals();
}

// Render signals
function renderSignals() {
  const container = document.getElementById('signals-container');
  
  if (signals.length === 0) {
    container.innerHTML = '<div class="empty-state">Aucun signal pour le moment</div>';
    return;
  }
  
  container.innerHTML = signals.map(s => `
    <div class="signal-card">
      <div class="signal-header">
        <span class="signal-market">${s.market}</span>
        <span class="signal-badge ${s.signal.toLowerCase()}">${s.signal}</span>
      </div>
      <div class="signal-confidence">Confiance: ${Math.round(s.confidence * 100)}%</div>
      <div class="signal-reason">${s.reason}</div>
      <div class="signal-time">${formatTime(s.time)}</div>
    </div>
  `).join('');
}

// Update portfolio display
function updatePortfolio() {
  document.getElementById('total-value').textContent = `$${portfolio.totalValue.toFixed(2)}`;
  document.getElementById('daily-pnl').textContent = `${portfolio.dailyPnL >= 0 ? '+' : ''}$${portfolio.dailyPnL.toFixed(2)}`;
  document.getElementById('open-positions').textContent = portfolio.openPositions;
  document.getElementById('win-rate').textContent = `${portfolio.winRate}%`;
  
  // Color coding
  const totalChange = document.getElementById('total-change');
  const dailyChange = document.getElementById('daily-change');
  
  const totalChangePct = ((portfolio.totalValue - 10000) / 10000 * 100).toFixed(2);
  totalChange.textContent = `${totalChangePct >= 0 ? '+' : ''}${totalChangePct}%`;
  totalChange.className = 'stat-change ' + (totalChangePct >= 0 ? 'positive' : 'negative');
  
  dailyChange.textContent = `${portfolio.dailyPnL >= 0 ? '+' : ''}${(portfolio.dailyPnL / 100).toFixed(2)}%`;
  dailyChange.className = 'stat-change ' + (portfolio.dailyPnL >= 0 ? 'positive' : 'negative');
}

// Format time
function formatTime(date) {
  const now = new Date();
  const diff = Math.floor((now - date) / 1000);
  
  if (diff < 60) return 'À l\'instant';
  if (diff < 3600) return `Il y a ${Math.floor(diff / 60)} min`;
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

// Update timestamp
function updateTimestamp() {
  document.getElementById('last-update').textContent = 
    `Dernière mise à jour: ${new Date().toLocaleString('fr-FR')}`;
}

// Manual refresh
function refreshData() {
  showToast('Rafraîchissement...');
  simulateMarketUpdates();
  
  // Add a manual signal
  addSignal({
    market: 'BTC/USDT',
    signal: 'HOLD',
    confidence: 0.72,
    reason: 'Marché stable — Attente de confirmation',
    time: new Date()
  });
}

// Chart.js init
function initChart() {
  const ctx = document.getElementById('pnlChart');
  if (!ctx) return;
  
  pnlChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'P&L Cumulé ($)',
        data: [],
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#94a3b8' }
        }
      },
      scales: {
        x: {
          ticks: { color: '#64748b' },
          grid: { color: '#334155' }
        },
        y: {
          ticks: { 
            color: '#64748b',
            callback: (val) => '$' + val.toFixed(0)
          },
          grid: { color: '#334155' }
        }
      }
    }
  });
}

// Update chart with trade data
function updateChart() {
  if (!pnlChart || trades.length === 0) return;
  
  let cumulativePnl = 0;
  const labels = [];
  const data = [];
  
  trades.forEach((trade, i) => {
    const pnl = trade.exitPrice ? (trade.exitPrice - trade.entryPrice) * trade.amount : 0;
    cumulativePnl += pnl;
    labels.push(new Date(trade.timestamp).toLocaleDateString('fr-FR'));
    data.push(cumulativePnl);
  });
  
  pnlChart.data.labels = labels;
  pnlChart.data.datasets[0].data = data;
  pnlChart.update();
}

// Render trades table
function renderTrades() {
  const tbody = document.getElementById('positions-body');
  const empty = document.getElementById('positions-empty');
  
  if (trades.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  
  empty.style.display = 'none';
  
  tbody.innerHTML = trades.map(t => {
    const pnl = t.pnl || ((t.exitPrice || t.currentPrice) - t.entryPrice) * t.amount;
    const pnlClass = pnl >= 0 ? 'positive' : 'negative';
    const status = t.closed ? 'Fermée' : 'Ouverte';
    
    return `
      <tr>
        <td>${t.market}</td>
        <td>${t.type}</td>
        <td>${t.amount}</td>
        <td>$${t.entryPrice.toFixed(4)}</td>
        <td>$${(t.exitPrice || t.currentPrice || t.entryPrice).toFixed(4)}</td>
        <td class="${pnlClass}">${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}</td>
        <td>${status}</td>
      </tr>
    `;
  }).join('');
}

// Toast notification
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// Start
init();
