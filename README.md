# Valuation for Financial Engineering — FRE-6103

Projects exploring consumer-loan valuation, the construction of a Treasury zero-coupon yield curve, the simulation and Lintner valuation of a CDO, and a variance-minimising hedge for a corn farmer. Each project includes its model (Excel workbook or Python script) and documentation describing the problem, assumptions, methodology, and results.

## Projects

| Project | Focus | Documentation |
| --- | --- | --- |
| 1. Two-Loan Comparison | Interactive loan comparison, repayment planning and lender stress tests | [Run Credit Desk](projects/01-two-loan-comparison/README.md#quick-start) |
| 2. Treasury Zero-Coupon Yield Curve | Treasury quote decoding, coupon cash flows, discount factors, and Nelson–Siegel–Svensson curve fitting | [Project README](projects/02-zcb-yield-curve/README.md) |
| 3. CDO Cash Flow Simulation (Part 1) | Fixed correlated default simulations, BIS defaultable bond cash flows, tranche waterfall, distributions and sensitivities | [Run the CDO dashboard](projects/03-cdo-simulation/README.md#quick-start) · [Paper](projects/03-cdo-simulation/paper/cdo_paper.pdf) |
| 4. CDO Valuation with the Lintner Model (Part 2) | Implied price of risk from the collateral, covariance-based tranche values, default indicators and optimal Class B size | [Project README](projects/04-cdo-lintner-valuation/README.md) |
| 5. Farmer Brown Corn Hedge | Minimum-variance hedge with volume, drought, basis and margin risk; futures vs OTC futures, options and crop insurance | [Project README](projects/05-farmer-brown-hedge/README.md) |

## Skills demonstrated

- **Loan valuation:** construct amortization schedules, account for financed fees, compare cash-flow borrowing rates, and evaluate early repayment using present value.
- **Credit portfolio analysis:** model expected defaults and prepayments, discount lender receipts, and assess portfolio profitability under alternative assumptions.
- **Fixed-income modeling:** decode Treasury quotes, reconstruct coupon schedules, distinguish clean and dirty prices, and evaluate a smooth zero-rate curve and its pricing residuals.
- **Credit simulation and structured products:** generate fixed, moment-matched normal draws, correlate default dates with a Cholesky factor, apply the BIS defaultable bond model, and distribute collateral cash through a CDO waterfall.
- **Risk-adjusted valuation:** back out a price of risk from an observed market price and value each tranche by its covariance with the collateral pool (Lintner certainty-equivalent method).
- **Hedging and derivatives:** design a minimum-variance hedge with futures, options and insurance by Monte Carlo simulation, including production, basis, drought and margin-funding risk.

## Getting started

**Two-Loan Comparison** includes a browser app alongside the Excel workbook. From the repository root, run `python3 -m http.server 8175 --bind 127.0.0.1 --directory projects/01-two-loan-comparison` and open [Credit Desk](http://127.0.0.1:8175/). The [project guide](projects/01-two-loan-comparison/README.md) covers repayment strategies, portfolio assumptions, example scenarios and model tests.

Download the workbook from the relevant project folder and open it in Microsoft Excel. Start with **Sheet 4 - Executive Summary** for Project 1 and **Methodology** for Project 2, then follow the supporting calculations and charts. Project 3 is a Python script: run `pip install -r requirements.txt` and `python cdo_simulation.py --case 121` in its folder, or read the paper. Project 4 runs the same way with `python cdo_valuation.py` and also has a live-formula Excel workbook. Project 5 is a one-page write-up with exhibits.

The workbooks are preserved as supplied. README results describe their saved values; the spreadsheets were inspected without changing formulas or recalculating them in Excel. Project 2 includes a Python refit, bond explorer and rate stress tests. See the [Treasury Desk setup guide](projects/02-zcb-yield-curve/README.md#quick-start).

## Repository contents

```text
projects/
  01-two-loan-comparison/
    index.html
    desk.css
    desk.mjs
    model.mjs
    model.test.mjs
    README.md
    MINI-PROJECT THE TWO-LOAN COMPARISON_hr2917 v1.0.xlsx
  02-zcb-yield-curve/
    README.md
    MiniProject2 ZCB Hr2917.xlsx
  03-cdo-simulation/
    README.md
    cdo_simulation.py
    requirements.txt
    paper/
      cdo_paper.pdf
      cdo_paper.tex
      figures/
  04-cdo-lintner-valuation/
    README.md
    cdo_valuation.py
    cdo_simulation.py
    CDO_Part2_Lintner_Valuation.xlsx
    requirements.txt
    paper/
      cdo_valuation_paper.pdf
      figures/
  05-farmer-brown-hedge/
    README.md
    Farmer_Brown_Hedge_hr2917.pdf
    figures/
```

The yield-curve workbook includes its Treasury observations in **Input Data**. Lecture PDFs, class examples, and other course materials are excluded. Assignment context is summarized in the project documentation rather than reproduced as lecture files.
