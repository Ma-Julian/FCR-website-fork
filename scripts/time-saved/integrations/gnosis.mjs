// Gnosis Chain: the bridge validators switched the Ethereum side to FCR on 7 Oct 2026
// (gnosischain/bridge-validator PR #9, ETH_BLOCK_PROCESSING_MODE=fcr). Before, they only read
// Ethereum events up to the finalized block (`block-finality` mode). Both bridges they run count,
// Ethereum → Gnosis only (the Gnosis side still waits for Gnosis finality).
import { logs, blockAt } from '../lib/rpc.mjs'

const ETH_RPC = process.env.ETH_RPC || 'https://rpc.mevblocker.io' // serves old logs without a key
const GNO_RPC = process.env.GNO_RPC || 'https://rpc.gnosischain.com'
// Blocks per eth_getLogs: MEV Blocker refuses wider ranges (Dec 2026), as in lib/opstack.mjs. Set
// ETH_LOG_RANGE with an ETH_RPC that allows fewer (rpc.flashbots.net: 2,000).
const ETH_CHUNK = Number(process.env.ETH_LOG_RANGE) || 10_000
// Omnibridge, the token bridge on top of the AMB: its Ethereum mediator emits
// TokensBridgingInitiated(address indexed token, address indexed sender, uint256 value, bytes32 indexed messageId)
// with the messageId of the AMB message that carries the tokens.
const OMNIBRIDGE = '0x88ad09518695c6c3712AC10a214bE5109a655671'
const TOKENS_BRIDGING_INITIATED = '0x59a9a8027b9c87b961e254899821c9a276b5efc35d1f7409ea4f291470f1629a'
// The xDAI bridge locks USDS on Ethereum (DAI is converted to USDS on the way in) and mints xDAI 1:1.
const USDS = '0xdc035d45d973e3ec169d2276ddab16f1e407384f'

// Ethereum-side request → Gnosis-side completion, matched by `match`; `key` identifies a transfer.
// `tokens(fromBlock, toBlock)` returns a function giving the { token, amount } an Ethereum log
// carried, or null (lib/tokens.mjs values it).
async function bridge({ eth, gno, match, key, ok = () => true, tokens = async () => () => null }, { from, to }) {
  const e = await blockAt(ETH_RPC, from, 12)
  const eTo = to ? (await blockAt(ETH_RPC, to, 12)).block : e.head
  const g = await blockAt(GNO_RPC, from - 3600, 5)
  const sent = await logs(ETH_RPC, { address: eth.address, topics: [eth.topic] }, e.block, eTo, ETH_CHUNK)
  const done = await logs(GNO_RPC, { address: gno.address, topics: [gno.topic] }, g.block, g.head, 100_000)
  const carried = await tokens(e.block, eTo)
  const ts = (l) => {
    if (!l.blockTimestamp) throw new Error('the RPC returned logs without blockTimestamp')
    return parseInt(l.blockTimestamp, 16)
  }
  const byMatch = new Map(done.map((l) => [match.gno(l), l]))
  const transfers = []
  let pending = 0
  for (const l of sent) {
    const d = byMatch.get(match.eth(l))
    if (!d) { pending++; continue }
    if (!ok(d)) continue // executed but failed on Gnosis: not a completed transfer
    transfers.push({ key: key(l), start: ts(l), end: ts(d), ...carried(l), sourceTx: l.transactionHash, destinationTx: d.transactionHash })
  }
  return { transfers, pending }
}

export default {
  id: 'gnosis', // same id as in data/integrations.json
  name: 'Gnosis Chain',
  // Last slow transfer started 15:37 UTC (793 s), first fast one 16:41 UTC (27 s); none in between.
  fcrSince: '2026-10-07T16:00:00Z',
  routes: [
    {
      id: 'amb',
      name: 'Arbitrary Message Bridge (Omnibridge and other apps)',
      baseline: { kind: 'finality' },
      contracts: { ethereum: '0x4C36d2919e407f0Cc2Ee3c993ccF8ac26d9CE64e', gnosis: '0x75Df5AF045d91108662D8080fD1FEFAd6aA0bb59' },
      // UserRequestForAffirmation(bytes32 indexed messageId, bytes) → AffirmationCompleted(sender, executor, bytes32 indexed messageId, bool status)
      fetch: (w) => bridge({
        eth: { address: '0x4C36d2919e407f0Cc2Ee3c993ccF8ac26d9CE64e', topic: '0x482515ce3d9494a37ce83f18b72b363449458435fafdd7a53ddea7460fe01b58' },
        gno: { address: '0x75Df5AF045d91108662D8080fD1FEFAd6aA0bb59', topic: '0xe194ef610f9150a2db4110b3db5116fd623175dca3528d7ae7046a1042f84fe7' },
        match: { eth: (l) => l.topics[1], gno: (l) => l.topics[3] },
        key: (l) => l.topics[1],
        ok: (l) => BigInt(l.data) === 1n,
        // Most AMB messages are Omnibridge token transfers. The rest are other apps' messages and
        // count as $0 (7 Oct to 2 Dec 2026: 112 of 2,578, some moving small amounts of tokens
        // through their own mediators, about $10k in all).
        tokens: async (fromBlock, toBlock) => {
          const sent = await logs(ETH_RPC, { address: OMNIBRIDGE, topics: [TOKENS_BRIDGING_INITIATED] }, fromBlock, toBlock, ETH_CHUNK)
          const byMessage = new Map(sent.map((l) => [l.topics[3], { token: '0x' + l.topics[1].slice(26), amount: BigInt('0x' + l.data.slice(2, 66)) }]))
          return (l) => byMessage.get(l.topics[1]) || null
        },
      }, w),
    },
    {
      id: 'xdai',
      name: 'xDAI bridge',
      baseline: { kind: 'finality' },
      contracts: { ethereum: '0x4aa42145Aa6Ebf72e164C9bBC74fbD3788045016', gnosis: '0x7301CFA0e1756B71869E93d4e4Dca5c7d0eb0AA6' },
      // UserRequestForAffirmation(address recipient, uint256 value, bytes32 nonce) → AffirmationCompleted(same fields)
      fetch: (w) => bridge({
        eth: { address: '0x4aa42145Aa6Ebf72e164C9bBC74fbD3788045016', topic: '0xf6968e689b3d8c24f22c10c2a3256bb5ca483a474e11bac08423baa049e38ae8' },
        gno: { address: '0x7301CFA0e1756B71869E93d4e4Dca5c7d0eb0AA6', topic: '0x6fc115a803b8703117d9a3956c5a15401cb42401f91630f015eb6b043fa76253' },
        match: { eth: (l) => l.data, gno: (l) => l.data },
        key: (l) => '0x' + l.data.slice(-64),
        tokens: async () => (l) => ({ token: USDS, amount: BigInt('0x' + l.data.slice(66, 130)) }),
      }, w),
    },
  ],
}
