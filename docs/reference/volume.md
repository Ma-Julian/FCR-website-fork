---
title: Value bridged with FCR
description: How fastconfirm.it measures what the transfers that relied on FCR were worth in US dollars, transfer by transfer, as a lower bound.
---

<script setup>
import data from '../../data/time-saved.json'
import integrations from '../../data/integrations.json'
import { TOKENS } from '../../scripts/time-saved/lib/tokens.mjs'

// Same rule as the home page: an integration counts once its entry is published, and once its
// transfers have values.
const published = new Set(integrations.filter((g) => !g.draft).map((g) => g.id))
const rows = data.integrations.filter((i) => published.has(i.id) && i.transfers > 0 && Number.isInteger(i.volumeUsd))
const usd = (v) => `$${v.toLocaleString('en-US')}`
const n = (v) => v.toLocaleString('en-US')
const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
// ETH itself (for integrations that move it) and WETH read as one entry.
const symbols = [...new Set(Object.values(TOKENS).map((t) => t.symbol))].filter((s) => s !== 'WETH').map((s) => (s === 'ETH' ? 'ETH (and WETH)' : s))
</script>

# Value bridged with FCR

The home page shows what the transfers that relied on FCR were worth, in US dollars. It is
measured on-chain, transfer by transfer, and it is a **lower bound**.

## The rule

For each transfer from Ethereum that an integration handled with FCR:

**value = the tokens it carried × their price in US dollars when it was sent**

- **Which transfers:** the same ones as in [Time saved by FCR](./time-saved): every transfer that
  started on Ethereum after the integration switched to FCR and arrived on the other side.
- **The tokens:** read from the transfer's own events on Ethereum, such as the amount it locked in
  the bridge.
- **The price:** [DefiLlama](https://defillama.com/docs/api)'s price for that token at the time of
  the Ethereum block the transfer started in: the nearest price point, usually seconds to minutes
  away.
- **Which tokens count:** a fixed list of the tokens that carry nearly all the value:
  {{ symbols.join(', ') }}. A transfer of any other token, or a message that carries no tokens,
  counts as $0, so a token with a thin market or an odd price can't inflate the figure.

So the real value is somewhat higher than the figure shown, which is also rounded down.

## Measured integrations

<table v-if="rows.length">
  <thead><tr><th>Integration</th><th>First FCR transfer</th><th>Transfers</th><th>With a listed token</th><th>Value when sent</th></tr></thead>
  <tbody>
    <template v-for="i in rows" :key="i.id">
      <tr v-for="r in i.routes" :key="i.id + r.id">
        <td>{{ i.name }} · {{ r.name }}</td>
        <td>{{ day(i.firstFcrDate) }}</td>
        <td>{{ n(r.transfers) }}</td>
        <td>{{ n(r.pricedTransfers) }}</td>
        <td>{{ usd(r.volumeUsd) }}</td>
      </tr>
    </template>
  </tbody>
</table>
<p v-else><em>No published integrations have values yet.</em></p>

The figures are re-measured from the chain every day, last on {{ day(data.checkedOn) }}.

**Gnosis Chain's bridges:**
- **Omnibridge**, the token bridge on the Arbitrary Message Bridge: the token and amount in its
  `TokensBridgingInitiated` event on Ethereum, matched to its message. Messages from other apps on
  the Arbitrary Message Bridge count as $0.
- **xDAI bridge:** the USDS locked on Ethereum, which the bridge mints 1:1 as xDAI on Gnosis Chain.

**Reproducing them:** individual transfers aren't stored, but anyone can measure them again: the
contracts are listed per integration in [Time saved by FCR](./time-saved), and DefiLlama's free
API gives the same prices (`https://coins.llama.fi/batchHistorical`).

To have your transfers counted, see [Add your integration](./time-saved#add-your-integration).
