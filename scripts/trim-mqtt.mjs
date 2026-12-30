const FROM_MQTT = /[\\/]node_modules[\\/]mqtt[\\/]/;

/**
 * esbuild plugin that leaves out the parts of mqtt the game does not use,
 * more than half of its compressed size:
 *
 * - `ws`: `mqttTransport.ts` selects the WebSocket built into Node.js.
 * - `socks`: a proxy, set only with MQTTJS_SOCKS_PROXY. With that variable the
 *   connection fails instead of silently skipping the proxy.
 * - `wx` and `ali`: connections of WeChat and Alipay mini programs.
 * - `readable-stream`: a copy of the streams built into Node.js.
 *
 * The other tests load the complete mqtt; `trim-mqtt.test.mjs` runs this one.
 *
 * @returns {NonNullable<import("tsup").Options["esbuildPlugins"]>[number]}
 */
export const trimMqtt = () => ({
  name: "trim-mqtt",
  setup(build) {
    build.onResolve({ filter: /^(?:ws|socks|\.\/wx|\.\/ali)$/ }, ({ path, importer }) =>
      FROM_MQTT.test(importer) ? { path, namespace: "trim-mqtt" } : undefined,
    );
    build.onLoad({ filter: /.*/, namespace: "trim-mqtt" }, () => ({
      contents: "module.exports = {};",
      loader: "js",
    }));
    build.onResolve({ filter: /^readable-stream$/ }, () => ({
      path: "node:stream",
      external: true,
    }));
  },
});
