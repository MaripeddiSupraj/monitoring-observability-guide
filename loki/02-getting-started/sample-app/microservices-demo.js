/**
 * Realistic Microservices Demo
 * Simulates 3 services: API, Database, Cache
 * Generates production-like logs with realistic patterns
 */

const services = {
    api: {
        name: 'api',
        endpoints: [
            '/api/users',
            '/api/orders',
            '/api/products',
            '/api/checkout',
            '/api/search'
        ],
        errorPatterns: [
            { type: 'database_timeout', weight: 30, severity: 'error' },
            { type: 'rate_limit_exceeded', weight: 20, severity: 'warn' },
            { type: 'validation_error', weight: 25, severity: 'warn' },
            { type: 'cache_miss', weight: 15, severity: 'info' },
            { type: 'slow_query', weight: 10, severity: 'warn' }
        ]
    },
    database: {
        name: 'database',
        queries: [
            'SELECT * FROM users WHERE id = ?',
            'UPDATE orders SET status = ? WHERE id = ?',
            'INSERT INTO logs (level, message) VALUES (?, ?)',
            'DELETE FROM cache WHERE expired_at < NOW()',
            'SELECT COUNT(*) FROM products WHERE category = ?'
        ],
        errorPatterns: [
            { type: 'connection_pool_exhausted', weight: 40, severity: 'error' },
            { type: 'deadlock_detected', weight: 30, severity: 'error' },
            { type: 'slow_query', weight: 20, severity: 'warn' },
            { type: 'replication_lag', weight: 10, severity: 'warn' }
        ]
    },
    cache: {
        name: 'cache',
        operations: ['GET', 'SET', 'DELETE', 'EXPIRE'],
        errorPatterns: [
            { type: 'eviction', weight: 50, severity: 'info' },
            { type: 'memory_pressure', weight: 30, severity: 'warn' },
            { type: 'connection_timeout', weight: 15, severity: 'error' },
            { type: 'cluster_failover', weight: 5, severity: 'error' }
        ]
    }
};

// Simulate user IDs
const userIds = Array.from({ length: 100 }, (_, i) => `user_${i + 1}`);
const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1'];
const environments = process.env.ENVIRONMENT || 'production';

function getRandomItem(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function getWeightedError(patterns) {
    const totalWeight = patterns.reduce((sum, p) => sum + p.weight, 0);
    let random = Math.random() * totalWeight;

    for (const pattern of patterns) {
        random -= pattern.weight;
        if (random <= 0) return pattern;
    }
    return patterns[0];
}

function generateTraceId() {
    return `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateTransactionId() {
    return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// API Service Logs
function generateAPILog() {
    const shouldError = Math.random() < 0.15; // 15% error rate
    const endpoint = getRandomItem(services.api.endpoints);
    const userId = getRandomItem(userIds);
    const traceId = generateTraceId();
    const responseTime = shouldError
        ? Math.floor(Math.random() * 3000) + 2000  // 2-5s for errors
        : Math.floor(Math.random() * 500) + 50;     // 50-550ms normal

    let log = {
        timestamp: new Date().toISOString(),
        service: 'api',
        level: shouldError ? 'error' : 'info',
        message: shouldError ? 'Request failed' : 'Request completed',
        endpoint: endpoint,
        method: 'GET',
        userId: userId,
        responseTime: responseTime,
        statusCode: shouldError ? (Math.random() < 0.5 ? 500 : 503) : 200,
        traceId: traceId,
        region: getRandomItem(regions),
        environment: environments,
        version: 'v2.1.0'
    };

    if (shouldError) {
        const error = getWeightedError(services.api.errorPatterns);
        log.errorType = error.type;
        log.level = error.severity;

        if (error.type === 'database_timeout') {
            log.message = 'Database query timeout exceeded';
            log.queryDuration = responseTime;
            log.component = 'database';
        } else if (error.type === 'rate_limit_exceeded') {
            log.message = 'Rate limit exceeded for user';
            log.rateLimitRemaining = 0;
        }
    }

    return log;
}

// Database Service Logs
function generateDatabaseLog() {
    const shouldError = Math.random() < 0.08; // 8% error rate
    const query = getRandomItem(services.database.queries);
    const queryTime = shouldError
        ? Math.floor(Math.random() * 5000) + 1000  // 1-6s for errors
        : Math.floor(Math.random() * 200) + 10;     // 10-210ms normal

    let log = {
        timestamp: new Date().toISOString(),
        service: 'database',
        level: shouldError ? 'error' : 'info',
        message: shouldError ? 'Query execution failed' : 'Query executed',
        component: 'database',
        queryType: query.split(' ')[0],
        queryDuration: queryTime,
        environment: environments,
        region: getRandomItem(regions)
    };

    if (shouldError) {
        const error = getWeightedError(services.database.errorPatterns);
        log.errorType = error.type;
        log.level = error.severity;

        if (error.type === 'connection_pool_exhausted') {
            log.message = 'Connection pool exhausted';
            log.activeConnections = 100;
            log.maxConnections = 100;
        } else if (error.type === 'deadlock_detected') {
            log.message = 'Deadlock detected during transaction';
            log.lockWaitTime = Math.floor(Math.random() * 1000);
        } else if (error.type === 'slow_query') {
            log.message = 'Query execution time exceeded threshold';
            log.querySql = query;
        }
    }

    return log;
}

// Cache Service Logs
function generateCacheLog() {
    const shouldError = Math.random() < 0.05; // 5% error rate
    const operation = getRandomItem(services.cache.operations);
    const key = `cache_key_${Math.floor(Math.random() * 1000)}`;

    let log = {
        timestamp: new Date().toISOString(),
        service: 'cache',
        level: 'info',
        message: `Cache ${operation} operation`,
        component: 'cache',
        operation: operation,
        key: key,
        hit: operation === 'GET' ? Math.random() > 0.3 : undefined,
        environment: environments,
        region: getRandomItem(regions)
    };

    if (shouldError) {
        const error = getWeightedError(services.cache.errorPatterns);
        log.errorType = error.type;
        log.level = error.severity;

        if (error.type === 'eviction') {
            log.message = 'Cache key evicted due to memory pressure';
            log.memoryUsagePercent = Math.floor(Math.random() * 20) + 80;
        } else if (error.type === 'connection_timeout') {
            log.message = 'Redis connection timeout';
            log.level = 'error';
        }
    }

    return log;
}

// Generate distributed trace (transaction across services)
function generateDistributedTrace() {
    const traceId = generateTraceId();
    const transactionId = generateTransactionId();
    const userId = getRandomItem(userIds);

    // API receives request
    const apiLog = {
        timestamp: new Date().toISOString(),
        service: 'api',
        level: 'info',
        message: 'Processing checkout request',
        endpoint: '/api/checkout',
        userId: userId,
        traceId: traceId,
        transactionId: transactionId,
        spanId: 'span_1',
        environment: environments
    };

    // Cache check
    setTimeout(() => {
        const cacheLog = {
            timestamp: new Date().toISOString(),
            service: 'cache',
            level: 'info',
            message: 'Cache lookup for user session',
            userId: userId,
            traceId: traceId,
            transactionId: transactionId,
            spanId: 'span_2',
            parentSpanId: 'span_1',
            hit: true,
            environment: environments
        };
        console.log(JSON.stringify(cacheLog));
    }, 50);

    // Database query
    setTimeout(() => {
        const dbLog = {
            timestamp: new Date().toISOString(),
            service: 'database',
            level: 'info',
            message: 'Insert order record',
            userId: userId,
            traceId: traceId,
            transactionId: transactionId,
            spanId: 'span_3',
            parentSpanId: 'span_1',
            queryDuration: 45,
            environment: environments
        };
        console.log(JSON.stringify(dbLog));
    }, 100);

    // API completes
    setTimeout(() => {
        const completeLog = {
            timestamp: new Date().toISOString(),
            service: 'api',
            level: 'info',
            message: 'Checkout completed successfully',
            endpoint: '/api/checkout',
            userId: userId,
            traceId: traceId,
            transactionId: transactionId,
            spanId: 'span_1',
            totalDuration: 150,
            environment: environments
        };
        console.log(JSON.stringify(completeLog));
    }, 150);

    console.log(JSON.stringify(apiLog));
}

// Main log generation
function generateLogs() {
    // Regular interval logs
    setInterval(() => {
        const serviceType = Math.random();

        if (serviceType < 0.6) {
            // 60% API logs
            console.log(JSON.stringify(generateAPILog()));
        } else if (serviceType < 0.85) {
            // 25% Database logs
            console.log(JSON.stringify(generateDatabaseLog()));
        } else {
            // 15% Cache logs
            console.log(JSON.stringify(generateCacheLog()));
        }
    }, 1000); // Every 1 second

    // Occasional distributed traces
    setInterval(() => {
        generateDistributedTrace();
    }, 10000); // Every 10 seconds

    // Simulate traffic burst every 2 minutes
    setInterval(() => {
        console.log(JSON.stringify({
            timestamp: new Date().toISOString(),
            service: 'api',
            level: 'info',
            message: 'Traffic burst detected',
            requestsPerSecond: Math.floor(Math.random() * 500) + 1000,
            environment: environments
        }));

        // Generate burst
        for (let i = 0; i < 20; i++) {
            setTimeout(() => {
                console.log(JSON.stringify(generateAPILog()));
            }, i * 50);
        }
    }, 120000); // Every 2 minutes
}

// Startup log
console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    service: 'microservices-demo',
    level: 'info',
    message: 'Microservices demo started',
    environment: environments,
    version: 'v1.0.0',
    services: ['api', 'database', 'cache']
}));

// Start generating logs
generateLogs();

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        service: 'microservices-demo',
        level: 'info',
        message: 'Shutting down gracefully',
        environment: environments
    }));
    process.exit(0);
});
