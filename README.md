# FoodLoop

FoodLoop routes surplus food from restaurants and Instamart stores to people before it expires. Students can buy it at a lower price, and NGOs are offered what is unlikely to sell.

This is a prototype for Swiggy Food for Thought 2.0. **All data is simulated. It makes no calls to Swiggy and is not affiliated with Swiggy.**

## Run it

Requires Node.js 22 or later. The browser tests also need Google Chrome.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Typecheck and production build |
| `npm run lint` | Lint |
| `npm test` | Unit tests for the engine and every user journey |
| `npm run e2e` | Browser tests in Chrome, against a production build |

On Windows, start the terminal in a path with a capital drive letter (`C:\`, not `c:\`). Vitest fails with "Cannot read properties of undefined (reading 'config')" otherwise.

## What you can do

| Dashboard | Journey |
|---|---|
| Students | Filter food, reserve it, get a pickup code |
| Restaurants | Log surplus, review a recovery plan, hand over orders |
| Instamart | Find batches that will not sell before expiry and release only those units |
| NGOs | Accept or decline an offer, check the food at pickup, record people served |
| Impact | See what was rescued, what was lost, and the estimates built on it |

The clock in the header is simulated. Moving it forward runs simulated shoppers, automatic donations and expiry. The circular arrow restarts the demo. State is saved in the browser and stays in step across tabs.

## What is real and what is simulated

| Part | Status |
|---|---|
| Recovery engine: pricing, forecast, NGO matching | Runs for real, using **rules and assumed numbers**. Not a trained model or an LLM |
| Order, donation and loss tracking | Runs for real, in the browser only |
| Outlets, NGOs, people, stock, prices | Fictional |
| Shoppers who buy when the clock moves | Simulated |
| 13 days of history on the Impact page | Simulated |
| Food pictures | Illustrations drawn in code, not product photos |
| Payments, delivery, notifications | Not built |
| Swiggy and Instamart | Not connected |

## How the recovery engine works

See [`src/services/matchingEngine.ts`](src/services/matchingEngine.ts).

1. **Price.** Starts at 25% off and discounts more as the sale deadline nears or stock outweighs expected demand. It never goes below the outlet's lowest price.
2. **Forecast.** Assumed hourly demand for the food type, adjusted for the discount, over the hours food is really on sale. With auto-donate on, that ends when unsold food goes to NGOs. It looks at most 5 hours ahead and keeps a 20% safety margin.
3. **NGO safety limits.** An NGO is ruled out if it is closed to offers, has declined this food, is vegetarian-only and the food is not, lacks cold storage for chilled food, is full, is too far away, or cannot arrive in time.
4. **NGO score.** Proximity 35, capacity fit 30, time to spare 20, need tonight 15.
5. **Plan.** Expected sales go to students and the rest is offered to NGOs. The partner can change the price, sell all or donate all.

Demand rates, time buffers and score weights are assumptions. Before a pilot, they need real sales data and review by a food-safety expert.

## Impact estimates

Food counts as rescued only after a student collects it or an NGO serves it. Both conversion factors can be changed on the Impact page:

- **2.5 kg CO₂e per kg of food:** our estimate from global totals in the FAO's *Food Wastage Footprint* (2013).
- **0.42 kg per meal:** a convention in food redistribution.

Check both against primary sources before quoting results.

## Swiggy MCP

The public documentation was read on 20 December 2026. It describes consumer tools for search, cart, ordering, tracking and table booking. The pages read list no tools for restaurant surplus, price setting, stock expiry or donations, so those parts would need a Swiggy partnership.

Production access is by invitation. The GitHub readme also says third-party app development is not permitted at this time, so confirm with Swiggy before building on it. The full mapping is in [`src/services/integrations.ts`](src/services/integrations.ts) and behind "Simulated data" in the app.

Sources: [builder docs](https://mcp.swiggy.com/builders/docs/), [access rules](https://mcp.swiggy.com/builders/docs/operate/access/), [GitHub readme](https://github.com/Swiggy/swiggy-mcp-server-manifest)

## Architecture

```
src/
  pages/       One file per dashboard
  components/  Shared interface parts
  store/       Reducer holding all state changes, provider, journey tests
  services/    Engine, impact maths, simulated data, MCP mapping
  types/       Data models
e2e/           Browser tests
```

All five dashboards read one shared state and change it only through the reducer, so an action in one role appears in the others.
