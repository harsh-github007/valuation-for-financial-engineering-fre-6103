# Treasury Desk — Zero-coupon yield curve

[Open Treasury Desk](https://treasury-desk-hr.vercel.app/) · [All valuation projects](../../README.md) · [Excel workbook](MiniProject2%20ZCB%20Hr2917.xlsx)

The workbook contains prices for 353 U.S. Treasury notes and bonds on September 4, 2026. The model uses 5,627 cash flows on 245 payment dates. The dashboard uses these data without a live market feed.

## Quick start

1. Install Python 3.
2. Open a terminal in the root directory of the repository.
3. Use these commands to start the server.

```sh
cd projects/02-zcb-yield-curve
python3 -m http.server 8176 --bind 127.0.0.1
```

4. Open [Treasury Desk](http://127.0.0.1:8176/).
5. Select **Curve**.
6. Set the maturity to 10 years.
7. Set the future payment to $10,000.

The workbook parameters give a present value of approximately $6,209.

To stop the server, push **Ctrl+C** in the terminal.

## Dashboard functions

| View | Procedure |
| --- | --- |
| Curve | Select a zero rate, a discount factor or a one-year forward rate. Export the curve or the payment dates. |
| Bond explorer | Select a bond by maturity or coupon. Check its payments and its price error. |
| Portfolio risk | Add a bond from **Bond explorer**. Set the face amounts. Change the rates at the two ends of the curve. |
| Model fit | Select a point on the chart. Compare the model price with the market price. |

The initial portfolio contains $10,000 of face value at each of three maturities near 2, 10 and 30 years. A page reload removes changes to the portfolio.

Before you reload the page, export the positions.

## Price calculations

Treasury prices use 32nds and eighths of a 32nd. For example, `99.312` gives `99 + (31 + 2/8) / 32 = 99.9765625`. The midpoint between the bid and ask prices is the clean price. The dirty price is the clean price plus accrued interest.

The model calculates payment dates at six-month intervals back from maturity. It keeps the month-end convention. Each coupon is half the annual coupon amount. The last payment includes the principal.

The Nelson–Siegel–Svensson (NSS) model uses six parameters for all bonds. In the equations, `t` is the time in years. The rate `r(t)` is a decimal. The function `d(t)` gives the discount factor.

```text
A(t, τ) = (1 − exp(−t / τ)) / (t / τ)
r(t) = β0 + β1 A(t, τ1)
       + β2 [A(t, τ1) − exp(−t / τ1)]
       + β3 [A(t, τ2) − exp(−t / τ2)]
d(t) = exp(−r(t) × t)
Model dirty price = Σ cash flow × d(payment time)
```

The one-year forward rate from year `t` is `(t+1) r(t+1) − t r(t)`. The rates use continuous compounding.

## Date conventions

The workbook uses accrued interest from the worksheet. It divides the number of days by 365 and rounds the result to four decimal places. The dashboard reproduces all 353 workbook prices with these inputs.

For a comparison, select **Recomputed accruals & times**. This option uses full precision and the actual number of days in each coupon period. The accrued interest changes for 50 bonds. The model keeps the same curve parameters.

## Price errors

The table gives the workbook results per $100 of face value. RMSE is the root mean square error.

| Metric | Saved value |
| --- | ---: |
| Price RMSE per $100 face | $0.147514 |
| Mean absolute pricing error | $0.088659 |
| Maximum absolute pricing error | $0.948389 |
| Bonds priced inside quoted bid/ask | 18.70% |

With the workbook coefficients and full-precision times and accruals, the RMSE is $0.147540. The independent fit with workbook conventions gives an RMSE of $0.147512. Both fits use the same sample for estimation and comparison.

The zero rate increases from approximately 3.7% to 5.4% near year 23. It decreases to 5.24% at year 30. Both fits have a negative long-term level.

Do not use the curve for maturities of more than 30 years.

## Portfolio risk

The model uses linear interpolation between the two rate changes. It applies the applicable rate change to each payment. Profit or loss is the difference between the two model prices at the same settlement date.

| Quantity | Calculation |
| --- | --- |
| Duration | Mean payment time with present values as weights |
| Convexity | Mean squared payment time with present values as weights |
| DV01 | First-order loss for a parallel rate increase of one basis point, `Σ vᵢ tᵢ / 10,000` |
| Second-order estimate | `Σ vᵢ (−xᵢ + xᵢ²/2)` |

The symbol `vᵢ` is the present value of a payment. The symbol `xᵢ` is its payment time multiplied by its rate change as a decimal. The calculation does not include financing and transaction costs.

## Optional data preparation

The dashboard includes the necessary data. The procedure below replaces `quotes.json` and `refit.json`. The workbook stays unchanged.

1. Install Python 3.12.
2. Go to the project directory.
3. On macOS or Linux, use these commands in sequence.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python extract.py
python fit.py
```

The extractor reads the last results from the workbook. Each quote contains the maturity, coupon, bid, ask, ask yield, accrued interest and reference model price. Only the tests use the reference model price.

The repository does not contain the original optimizer. The new `fit.py` script uses the workbook cash flows and the dirty midpoints. It uses SciPy least squares with five initial pairs of decay parameters.

The beta limits are −1 and 1. The decay limits are 0.05 and 50 years. The script keeps the converged result with the smallest sum of squared errors.

## Tests

1. Install Node.js 20 or a later version.
2. In the project directory, use `node --test test.mjs`.

The tests check all 353 prices, the payment dates, the error measures, the forward rates and the portfolio sensitivities.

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
