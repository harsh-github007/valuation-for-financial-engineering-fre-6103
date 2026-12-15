# Treasury Desk — Zero-Coupon Yield Curve

[Open Treasury Desk](https://treasury-desk-hr.vercel.app/) · [All valuation projects](../../README.md)

Explore 353 US Treasury notes and bonds from the September 4, 2026 [workbook snapshot](MiniProject2%20ZCB%20Hr2917.xlsx). The app values 5,627 cash flows across 245 dates. The original workbook stays unchanged.

## Quick start

From the repository root, run the following commands with Python 3 installed.

```sh
cd projects/02-zcb-yield-curve
python3 -m http.server 8176 --bind 127.0.0.1
```

Open [Treasury Desk](http://127.0.0.1:8176/). The browser uses the bundled data and performs the pricing locally. No API key or market feed is needed.

| View | What to try |
| --- | --- |
| Curve | Select 10 years. The workbook fit values a $10,000 payment at about $6,209. Switch between annual zero rates, discount factors and one-year forwards. Export the grid or payment dates. |
| Bond explorer | Search by coupon or maturity, filter by spread and sort by absolute error. Select a security to inspect each discounted payment. Export the filtered list or a schedule. |
| Portfolio risk | Start with $10,000 face each near 2, 10 and 30 years. Add securities from the explorer. Change face values or shock the short and long ends separately. Export the positions before reloading. |
| Model fit | Select an outlier to inspect the bond. Compare the workbook coefficients with the independent refit while holding the pricing convention fixed. |

## Reproduce the results

Run `node --test test.mjs` in this folder with Node.js 20 or later. The tests compare all model dirty prices with cached workbook values and check the schedule, error metrics, refit, forward rates and portfolio sensitivities.

The optional data rebuild uses Python 3.12. Run these commands from the same project folder.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python extract.py
python fit.py
node --test test.mjs
```

The extractor reads stored worksheet values without recalculating Excel. Each row in `quotes.json` contains maturity, coupon percentage, quoted bid, quoted ask, asked yield percentage, accrued interest and a reference model dirty price used only by tests.

The original optimizer was unavailable. The new `fit.py` uses the workbook cash-flow matrix and dirty midpoints. It runs SciPy least squares from five decay pairs and saves the best converged coefficients to `refit.json`. Beta bounds are −1 to 1. Decay bounds are 0.05 to 50 years. The procedure targets this workbook layout and settlement date.

## Methodology

1. **Decode Treasury quotes.** Prices use 32nds plus eighths of a 32nd. The quote `99.312` decodes to `99 + (31 + 2/8) / 32 = 99.9765625`.
2. **Build invoice prices.** Use the decoded bid/ask midpoint as clean price, then add accrued interest using semiannual Actual/Actual coupon conventions.
3. **Reconstruct payments.** Step backward in six-month intervals from each maturity, preserving month-end conventions. Each semiannual coupon equals half the annual coupon percentage per $100 face; principal is paid at maturity.
4. **Fit a smooth zero curve.** Use the six-parameter Nelson–Siegel–Svensson (NSS) model. Use the saved parameters or select the independent refit.
5. **Discount and reprice.** Evaluate the curve at each payment date, discount the individual cash flows, sum them by bond, and compare model prices against observed prices.

With `t` in years and rates expressed as decimals:

```text
A(t, τ) = (1 − exp(−t / τ)) / (t / τ)
r(t) = β0 + β1 A(t, τ1)
       + β2 [A(t, τ1) − exp(−t / τ1)]
       + β3 [A(t, τ2) − exp(−t / τ2)]
d(t) = exp(−r(t) × t)
Model dirty price = Σ cash flow × d(payment time)
```

The model fits all bonds simultaneously. The one-year forward starting at time `t` is `(t+1) r(t+1) − t r(t)`. Rates use continuous compounding. Prices and errors are per $100 face.

### Date conventions and model risk

The default uses cached accrued interest and rounds elapsed days divided by 365 to four decimals, matching all 353 workbook dirty prices. **Recomputed accruals & times** uses full precision and computes accrued interest from actual days in the reconstructed semiannual period. This changes 50 accruals. With the original coefficients the price RMSE moves from 0.147514 to 0.147540. Switching conventions reprices the bonds without re-estimating coefficients.

The independent fit gives 0.147512 RMSE under workbook conventions. The small improvement is in-sample. Both parameter sets have a negative long-run level. Avoid extrapolation past the 30-year horizon.

### Portfolio calculations

A linear shock interpolates between the two endpoint shifts in basis points. Each cash flow is repriced at its own shocked zero rate. For present values `vᵢ` and payment times `tᵢ`, duration and convexity are the value-weighted means of `tᵢ` and `tᵢ²`. DV01 is `Σ vᵢ tᵢ / 10,000`. The second-order estimate sums `vᵢ (−xᵢ + xᵢ²/2)` where `xᵢ` is time multiplied by the local decimal rate shock. P&L is an instantaneous model-price change before financing or trading costs.

## Saved fit diagnostics

| Metric | Saved value |
| --- | ---: |
| Price RMSE per $100 face | $0.147514 |
| Mean absolute pricing error | $0.088659 |
| Maximum absolute pricing error | $0.948389 |
| Bonds priced inside quoted bid/ask | 18.70% |

Within the fitted horizon, zero rates rise from approximately 3.7% at the short end to roughly 5.3–5.4% around 20–25 years, then ease to approximately 5.24% at 30 years. The fit is a smooth approximation: its residuals generally exceed the narrow bid/ask intervals, as the inside-spread statistic shows.

## Workbook guide

| Worksheet | Contents |
| --- | --- |
| Methodology | Data conventions, cash-flow construction, model, fitting, and outputs |
| Input Data | Treasury observations, quote decoding, accrued interest, model prices, and residuals |
| Cash Flows | Bond-level coupon/principal amounts linked to payment-date discount factors |
| ZCB Curve - Payment Dates | Rates and discount factors for the 245 distinct payment dates |
| ZCB Curve - Smooth Grid | Rates and discount factors on a 0.1-year grid through 30 years |
| Curve Chart | Yield-curve visualization |
| Fit Diagnostics | NSS parameters, error metrics, and implementation notes |
