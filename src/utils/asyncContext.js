'use strict';

const { AsyncLocalStorage } = require('async_hooks');

const storage = new AsyncLocalStorage();

module.exports = {
  // Wrap a request handler so everything it awaits inherits the same store
  run: (context, fn) => storage.run(context, fn),
  get: () => storage.getStore() || {},
  getRequestId: () => (storage.getStore() || {}).requestId,
};
