/**
 * Stands in for the Node package `ws`, which `ts-kraken` imports: opens a
 * browser `WebSocket`. It reads the global at each connection, because the fake
 * Kraken (`APP_REACT_KRAKEN_PROXY_URL="mock"`) replaces it after this file has
 * loaded.
 *
 * @param {string} url
 * @param {string | string[]} [protocols]
 */
export default function BrowserWebSocket(url, protocols) {
  return new globalThis.WebSocket(url, protocols);
}
