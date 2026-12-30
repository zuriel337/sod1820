// Loaded before every node test of the preservation run: a test reaches this computer only, so none of them can read or write the live site.
// The same rule as localNetworkOnly.mjs gives a browser. Child processes inherit it through NODE_OPTIONS.
import net from 'node:net';

const LOCAL = /^(localhost|127\.|0\.0\.0\.0|\[?::1\]?$|\[?::ffff:127\.)/i;
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function connectLocalOnly(...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const to = first && typeof first === 'object' ? first : { port: first, host: typeof args[1] === 'string' ? args[1] : undefined };
  if (to.path || !to.host || LOCAL.test(to.host)) return connect.apply(this, args);
  process.nextTick(() => this.destroy(new Error(`a test reaches this computer only, not ${to.host}`)));
  return this;
};
