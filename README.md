# Valuation models

Six studies examine the cost of borrowing, Treasury discount curves, structured credit, commodity hedging and corporate leverage. The project guides document assumptions, calculations and results.

## Live dashboards

[Open Credit Desk](https://credit-desk-hr.vercel.app/) · [Open Treasury Desk](https://treasury-desk-hr.vercel.app/) · [Open CDO simulation](https://cdo-waterfall-hr.vercel.app/) · [Open Tranche valuation](https://tranche-valuation-hr.vercel.app/)

Credit Desk and Treasury Desk run in the browser. The two structured credit dashboards calculate scenarios with Python on Vercel. The remaining studies are available as project guides and supporting files.

## Projects

| Project | Focus | Documentation |
| --- | --- | --- |
| 1. Two-Loan Comparison | Interactive loan comparison, repayment planning and lender stress tests | [Run Credit Desk](projects/01-two-loan-comparison/README.md#quick-start) |
| 2. Treasury Zero-Coupon Yield Curve | Treasury quote decoding, coupon cash flows, discount factors, and Nelson–Siegel–Svensson curve fitting | [Run Treasury Desk](projects/02-zcb-yield-curve/README.md#quick-start) |
| 3. CDO Cash Flow Simulation (Part 1) | Fixed correlated default simulations, BIS defaultable bond cash flows, tranche waterfall, distributions and sensitivities | [Run the CDO dashboard](projects/03-cdo-simulation/README.md#quick-start) |
| 4. CDO Valuation with the Lintner Model (Part 2) | Implied price of risk from the collateral, covariance-based tranche values, default indicators and optimal Class B size | [Run tranche valuation](projects/04-cdo-lintner-valuation/README.md#quick-start) |
| 5. Farmer Brown Corn Hedge | Minimum-variance hedge with volume, drought, basis and margin risk; futures vs OTC futures, options and crop insurance | [Project README](projects/05-farmer-brown-hedge/README.md) |
| 6. Merton Model | Optimal leverage, distress costs and selective default protection | [Project README](projects/06-merton-buffett-structured-transaction/README.md) |

## Local dashboards

Run each command from the repository root in its own terminal. Both structured credit servers require NumPy. Each project guide includes setup instructions and tests.

| Dashboard | Command | Local preview |
| --- | --- | --- |
| Credit Desk | `python3 -m http.server 8175 --bind 127.0.0.1 --directory projects/01-two-loan-comparison` | [Loan comparison](http://127.0.0.1:8175/) |
| Treasury Desk | `python3 -m http.server 8176 --bind 127.0.0.1 --directory projects/02-zcb-yield-curve` | [Zero curve](http://127.0.0.1:8176/) |
| Structured credit | `python3 projects/03-cdo-simulation/server.py` | [CDO simulation](http://127.0.0.1:8177/) |
| Tranche valuation | `python3 projects/04-cdo-lintner-valuation/server.py` | [Class B sizing](http://127.0.0.1:8178/#size) |

## Deploying updates

Run `python3 prepare_sites.py ../valuation-sites` with Python 3.10 or later from the repository root. Choose a fresh output directory. The script stages four sites with separate public assets. Only the two credit models with Python endpoints require server functions. The source workbooks stay in the repository.

Run `vercel deploy ../valuation-sites/credit-desk --project credit-desk-hr --prod` to update Credit Desk with an authenticated Vercel CLI and access to the project. For the other sites, substitute `treasury-desk`, `cdo-waterfall` or `tranche-valuation` in both the directory and project name, keeping the `-hr` suffix on the project name. Refresh the staged copies before deploying changes. The current deployments use the CLI, so merging changes alone does not republish them.

## Using the models

- **Loans and Treasury rates** — Open the Excel workbooks. Begin with **Sheet 4 - Executive Summary** for the loan comparison and **Methodology** for the yield curve. The Treasury observations are in **Input Data**. Treasury Desk includes a reproducible fit in `fit.py` and an interactive bond explorer.
- **Structured credit** — Open the [simulation paper](projects/03-cdo-simulation/paper/cdo_paper.pdf) and compare its cash flows with the [valuation workbook](projects/04-cdo-lintner-valuation/CDO_Part2_Lintner_Valuation.xlsx). To run either model, install its dependencies with `python -m pip install -r requirements.txt` from its folder. Run `python cdo_simulation.py --case 121` in project 3 or `python cdo_valuation.py` in project 4.
- **Corn hedging** — Review the [exhibits](projects/05-farmer-brown-hedge/figures/) alongside the hedge assumptions and stress tests in the project guide.
- **Capital structure** — Read the [deal sheet](projects/06-merton-buffett-structured-transaction/Mini%20Project%206%20-%20Deal%20Sheet.pdf) alongside the [Merton model](projects/06-merton-buffett-structured-transaction/Mini%20Project%206%20-%20Excel%20Model.xlsx). Compare the proposed fee with the fee sensitivity table.

The workbook results reflect saved values. The original formulas are unchanged.

## Skills demonstrated

- **Loan valuation** — construct amortization schedules, account for financed fees, compare cash-flow borrowing rates, and evaluate early repayment using present value.
- **Credit portfolio analysis** — model expected defaults and prepayments, discount lender receipts, and assess portfolio profitability under alternative assumptions.
- **Fixed-income modeling** — decode Treasury quotes, reconstruct coupon schedules, distinguish clean and dirty prices, and evaluate a smooth zero-rate curve and its pricing residuals.
- **Credit simulation and structured products** — generate fixed, moment-matched normal draws, correlate default dates with a Cholesky factor, apply the BIS defaultable bond model, and distribute collateral cash through a CDO waterfall.
- **Risk-adjusted valuation** — back out a price of risk from an observed market price and value each tranche by its covariance with the collateral pool (Lintner certainty-equivalent method).
- **Hedging and derivatives** — design a minimum-variance hedge with futures, options and insurance by Monte Carlo simulation, including production, basis, drought and margin-funding risk.
- **Capital structure** — evaluate leverage, distress costs and selective protection under the Merton model.
