# Web3 Order Simulator

What happens if a trading app receives the same execution report twice? This interactive INJ/USDT example shows how to keep a limit order, its reserved funds and the available balance in sync across duplicate messages and reconnections.

**[Order model](order.ts)** · **[Vue 3 interface](ui.ts)** · **[Tests](tests.cjs)** · **[Solidity example](FillCounter.sol)**

## Try the duplicate

Open [index.html](index.html) locally in a browser. The demo runs offline with the bundled Vue runtime and compiled JavaScript. No build, wallet or API key is required.

1. The order starts with 4 of 10 INJ filled. Note the available balance of **252.60 USDT**.
2. Select **Next**. The first execution arrives a second time. The balance and filled quantity stay the same.
3. Select **Next** again. The replay contains a known fill and a new one. Only the new 3 INJ count.
4. Open **Events** and search for `F-01` to see each delivery. Return to **Order** and try cancelling before the final fill.

## How the balances change

The example starts with 500.00 USDT and a limit of 24.80 USDT per INJ. The table follows the full sequence without cancellation. All amounts except the filled quantity are in USDT.

| Event | Filled INJ | Spent | Reserved | Available |
| --- | ---: | ---: | ---: | ---: |
| Place order | 0 | 0.00 | 248.00 | 252.00 |
| F-01 buys 4 at 24.65 | 4 | 98.60 | 148.80 | 252.60 |
| F-01 arrives again | 4 | 98.60 | 148.80 | 252.60 |
| Replay F-01 and buy 3 at 24.72 with F-02 | 7 | 172.76 | 74.40 | 252.84 |
| F-03 buys 3 at 24.78 | 10 | 247.10 | 0.00 | 252.90 |

The pure reducer in [order.ts](order.ts) tracks fill IDs within one order. It ignores previously applied IDs and validates each new fill before returning the next state. It uses integer cents and whole INJ so that **spent + reserved + available** always equals the starting balance. Cancelling releases the unfilled reserve and keeps completed fills.

## Build and test

With Node.js 24, run the nine tests against the included JavaScript.

```sh
node --test tests.cjs
```

After changing TypeScript, install the pinned compiler and run the complete check.

```sh
npm ci
npm run check
```

The check compiles [order.ts](order.ts) and [ui.ts](ui.ts), then runs the model tests. They cover partial fills, duplicate delivery, replay, cancellation, invalid batches, balance conservation, limit checks and the chart's latest quote.

## Scope

All market events are simulated. The example uses a single order with stable execution IDs, no fees and no live exchange connection. It treats cancellation as final. A real integration would also reconcile late or conflicting reports against the exchange.

The **Contract** tab models the two input checks in [FillCounter.sol](FillCounter.sol) using TypeScript. It runs independently of the order. The browser does not execute EVM bytecode or submit blockchain transactions. The Solidity sample omits settlement and access controls.

The interface defaults to English. Set the document language to `pl` in [index.html](index.html) for Polish. Vue 3.5.46 is bundled under its [MIT license](Vue-LICENSE.txt).
