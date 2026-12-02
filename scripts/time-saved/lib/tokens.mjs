// Tokens whose transfers count towards the value bridged with FCR, by their address on Ethereum
// (every transfer measured here starts there). Each is valued at its USD price when the transfer
// started (lib/prices.mjs). A transfer of any other token, or a message that carries none, counts
// as $0, so the total is a lower bound, and a token with a thin or odd market can't inflate it.
//
// The list holds the tokens that carry nearly all the value: on Gnosis Chain's two bridges from
// 7 Oct to 2 Dec 2026, everything listed was 99.97% of what DefiLlama could price at all. run.mjs
// prints the most-used unlisted tokens on every run, so the list can grow. To add one: its
// address in lowercase, its symbol and its `decimals()` as read on-chain.
export const TOKENS = {
  eth: { symbol: 'ETH', decimals: 18, coin: 'coingecko:ethereum' }, // native ETH, for integrations that move it
  '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2': { symbol: 'WETH', decimals: 18 },
  '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0': { symbol: 'wstETH', decimals: 18 },
  '0x2260fac5e5542a773aa44fbcfedf7c193bc2c599': { symbol: 'WBTC', decimals: 8 },
  '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48': { symbol: 'USDC', decimals: 6 },
  '0xdac17f958d2ee523a2206206994597c13d831ec7': { symbol: 'USDT', decimals: 6 },
  '0xdc035d45d973e3ec169d2276ddab16f1e407384f': { symbol: 'USDS', decimals: 18 },
  '0x6b175474e89094c44da98b954eedeac495271d0f': { symbol: 'DAI', decimals: 18 },
  '0x1abaea1f7c830bd89acc67ec4af516284b1bc33c': { symbol: 'EURC', decimals: 6 },
  '0x6810e776880c02933d47db1b9fc05908e5386b96': { symbol: 'GNO', decimals: 18 },
  '0xaa7a9ca87d3694b5755f213b5d04094b8d0f0a6f': { symbol: 'TRAC', decimals: 18 },
  '0x93ed3fbe21207ec2e8f2d3c3de6e058cb73bc04d': { symbol: 'PNK', decimals: 18 },
  '0x0001a500a6b18995b03f44bb040a5ffc28e45cb0': { symbol: 'OLAS', decimals: 18 },
  '0x19062190b1925b5b6689d7073fdfc8c2976ef8cb': { symbol: 'BZZ', decimals: 16 },
  '0xf5581dfefd8fb0e4aec526be659cfab1f8c781da': { symbol: 'HOPR', decimals: 18 },
  '0xdef1ca1fb7fbcdc777520aa7f396b4e015f497ab': { symbol: 'COW', decimals: 18 },
  '0x5afe3855358e112b5647b952709e6165e1c1eeee': { symbol: 'SAFE', decimals: 18 },
  '0x514910771af9ca656af840dff83e8264ecf986ca': { symbol: 'LINK', decimals: 18 },
  '0xc770eefad204b5180df6a14ee197d99d808ee52d': { symbol: 'FOX', decimals: 18 },
}

// The token a transfer carries, if it is listed: { symbol, decimals, coin } (coin = DefiLlama's id).
export function tokenOf(token) {
  const key = String(token || '').toLowerCase()
  const t = TOKENS[key]
  return t ? { ...t, coin: t.coin || `ethereum:${key}` } : null
}
