# Merton model — Debt and default protection

[Deal sheet](Mini%20Project%206%20-%20Deal%20Sheet.pdf) · [Excel model](Mini%20Project%206%20-%20Excel%20Model.xlsx) · [All valuation projects](../../README.md)

The model calculates the debt face value that gives the maximum present value (PV) to the owner. The example compares a firm without protection with a firm that buys a one-year contract. Warren Buffett is the assumed counterparty in this example.

## Quick start

1. Install Python 3.
2. Open a terminal in the root directory of the repository.
3. Use these commands to start the server.

```sh
cd projects/06-merton-buffett-structured-transaction
python3 -m http.server 8180 --bind 127.0.0.1
```

4. Open [Debt protection](http://127.0.0.1:8180/).

## Example

1. Select **Reset** to load **Workbook case**.
2. Check the owner value of $89.77.
3. Clear **Whole-dollar baseline** to compare the two fractional results.
4. Select **Fee sensitivity**.
5. Select a fee to calculate the new debt amount.

## Dashboard calculations

The dashboard compares the selected contract with two cases without protection. One case uses the best debt amount. The other case uses the selected debt amount.

The search tests each whole dollar from $0 through $600. It then tests fractional amounts near the best result. The optimal face value can differ from the workbook result by approximately $0.01. The workbook results below use the original parameters.

**Export debt scan** gives all 601 whole-dollar results in a CSV file. The chart shows part of this range. The asset value control below the table shows the contract payment at maturity.

## Tests

1. Push **Ctrl+C** to stop the server.
2. Install Node.js 20 or a later version.
3. In the project directory, use `node --test test.mjs`.

## Model parameters

| Parameter | Value |
| --- | ---: |
| Initial asset value | $100 |
| Physical asset drift | 10% |
| Risk-free rate | 5% |
| Asset volatility | 60% |
| Maturity | 1 year |
| Distress cost | $50 |
| Tax rate | 40% |

## Protection contract

The contract uses three amounts and one fee rate.

| Symbol | Definition |
| --- | --- |
| `F` | Face value of zero-coupon debt |
| `A(T)` | Asset value at maturity |
| `Z` | Distress cost |
| `k` | Positive fee rate as a decimal |

The lower limit is `H = max(kF/(1+k), F − Z/k)`. If `H < A(T) < F`, the counterparty pays `F − A(T)`. In all other cases, the payment is zero.

The contract supplies funds only if the distress cost that the firm avoids exceeds the fee on the payment. The fair value `P` is the discounted expected payment under the risk-neutral distribution. The initial premium is `(1+k)P`.

For each fee, the model selects the debt face value that gives the maximum owner PV.

```text
Owner PV = 100 − PV(taxes) − PV(distress) − kP
```

## Results at a 10% fee

| Valuation at closing | No deal | Selective protection |
| --- | ---: | ---: |
| Debt face value | $44.00 | $145.55 |
| Debt proceeds | $36.63 | $138.34 |
| Equity value | $35.62 | $7.66 |
| PV of taxes | $23.75 | $5.11 |
| PV of distress | $3.99 | $0.01 |
| Protection premium | $0.00 | $56.22 |
| **Owner value** | **$72.26** | **$89.77** |

The case without protection uses a debt face value of $44 in whole dollars. With fractional amounts, the optimum is $44.42.

The gain relative to the $44 case is **$17.52 (24.2%)**. The model calculates the gain before it rounds the values in the table. The tax savings are $18.644 and the distress savings are $3.983. The fee is $5.111.

The firm uses the debt proceeds to pay the premium. The owner receives the remaining proceeds and keeps the equity.

## Selected fee rates

| Fee | Optimal debt face | Owner value |
| ---: | ---: | ---: |
| 1% | $286.43 | $97.50 |
| 5% | $182.65 | $92.97 |
| 10% | $145.55 | $89.77 |
| 20% | $114.05 | $85.99 |
| 30% | $98.61 | $83.67 |
| 50% | $82.57 | $80.86 |
| 100% | $66.77 | $77.65 |
| 200% | $56.77 | $75.36 |
| 350% | $51.83 | $74.16 |

The contract increases owner PV at each fee in the table. As the fee increases, the optimum debt face value decreases. The contract then supplies protection for a smaller range of asset values.

## Assumptions and limits

- The model uses risk-neutral probabilities for present values. The dashboard uses the physical asset drift for default and payout probabilities. The asset value at maturity determines the actual contract payment.
- The model assumes a tax deduction for the full face value of debt. It assumes no tax on protection payments.
- The model assumes that the counterparty makes each payment in full. Collateral or a guarantee can decrease counterparty risk.
- The tax assumptions apply only to this example.
