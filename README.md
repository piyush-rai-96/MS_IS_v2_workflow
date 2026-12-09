# IS + MS Cross-Product Demo

A clickable prototype of the daily markdown loop across InventorySmart (Iris) and MarkSmart: find the risk, decide what to release, recompute average sell-through, review in MarkSmart, get owner approval, and publish updated strategies.

Built with React, Vite, framer-motion and `impact-ui`. All data is illustrative sample data.

```bash
npm install
npm run dev      # http://localhost:5174
npm run build
```

See [DEMO_GUIDE.md](DEMO_GUIDE.md) for the click-by-click walkthrough. A built-in Demo guide highlights the next click.

## Where the data lives

Every hardcoded input is in one file: [`src/demoData.js`](src/demoData.js). Edit numbers there and every screen follows.

| Section | What to hardcode |
|---|---|
| `PORTFOLIO` | Baseline sell-through, points the full plan adds, today, stores, DCs, weeks of markdowns |
| `STANDARD` | Style-colors in play that no plan touches |
| `CAPACITY` | Stores that overflow under the plans, how many units, where they are redirected |
| `PLANS`, `J` | Per style-color: dates, depth, sell-through before and after, confidence, stock, new-store allocations, transfers, DC holds |
| `ECON`, `SPEC_NO`, `SPEC_EXT`, `SPEC_S2S` | Per-unit margins and the net benefit of each plan, extension and transfer |
| `DATE_EXTENSION`, `STORE_EXTENSION`, `REC_RULE` | Which style-colors qualify for a date extension, how its lift is projected, the confidence shown for new stores, the rule behind the suggested scenario |
| `IRIS_SCENARIOS`, `MS_SCENARIOS`, `ACTION_COPY` | Scenario names, tags, risk and "best when" lines, action titles and the steps shown while they run |

Only type inputs. These are computed, never typed: total style-colors, the full-plan benefit (`SPEC_MAX`), first markdown date and days to it, every scenario's net and sell-through, shares and counts.

After editing, open the app in dev: the console prints `[demoData] consistent`, or lists what does not reconcile (`checkDemoData()` in the same file).
