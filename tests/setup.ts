/**
 * Jest Test Setup
 *
 * This file runs before each test file.
 * Use it to set up global test configuration.
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.MONGODB_URI_TEST = 'mongodb://localhost:27017/nodejs_template_test';

// Increase timeout for async operations
jest.setTimeout(30000);

// Global beforeAll hook
beforeAll(async () => {
    // Add any global setup here
});

// Global afterAll hook
afterAll(async () => {
    // Add any global teardown here
});
