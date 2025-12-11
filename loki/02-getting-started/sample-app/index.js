const LOG_LEVELS = ['info', 'warn', 'error'];
const ACTIONS = ['login', 'logout', 'checkout', 'view_product', 'add_to_cart', 'search', 'update_profile'];
const MESSAGES = {
  info: [
    'User action completed successfully',
    'Request processed',
    'Data retrieved from database',
    'Cache hit',
    'API call succeeded'
  ],
  warn: [
    'Slow query detected',
    'Rate limit approaching',
    'Cache miss',
    'Retry attempt',
    'Deprecated API usage'
  ],
  error: [
    'Database connection timeout',
    'Invalid user input',
    'Authentication failed',
    'Service unavailable',
    'Network error occurred'
  ]
};

function getRandomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomLevel() {
  const rand = Math.random();
  if (rand < 0.7) return 'info';      // 70% info
  if (rand < 0.9) return 'warn';      // 20% warn
  return 'error';                      // 10% error
}

function generateLog() {
  const level = getRandomLevel();
  const action = getRandomItem(ACTIONS);
  const message = getRandomItem(MESSAGES[level]);
  const userId = `user_${Math.floor(Math.random() * 1000)}`;
  const duration = Math.floor(Math.random() * 500);
  
  const logEntry = {
    timestamp: new Date().toISOString(),
    level: level,
    message: message,
    userId: userId,
    action: action,
    duration: duration,
    requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  };
  
  // Output as JSON for easy parsing
  console.log(JSON.stringify(logEntry));
}

function main() {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'info',
    message: 'Sample application started',
    version: '1.0.0'
  }));
  
  // Generate a log every 2 seconds
  setInterval(generateLog, 2000);
  
  // Occasionally generate bursts of logs
  setInterval(() => {
    const burstSize = Math.floor(Math.random() * 10) + 5;
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'info',
      message: `Processing batch of ${burstSize} requests`
    }));
    
    for (let i = 0; i < burstSize; i++) {
      setTimeout(generateLog, i * 100);
    }
  }, 30000); // Every 30 seconds
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'info',
    message: 'Sample application shutting down'
  }));
  process.exit(0);
});

main();
