# Project 6 — Merton Model: Optimal Debt and Selective Default Protection

[Deal sheet](Mini%20Project%206%20-%20Deal%20Sheet.pdf) · [Excel model](Mini%20Project%206%20-%20Excel%20Model.xlsx) · [All valuation projects](../../README.md)

## Assignment context

Use the Merton model with taxes and distress costs to find the optimal debt level for a firm with $100 in assets. Then structure a one-year OTC transaction with Warren Buffett, who charges a markup on the fair value of the protection, and reoptimise the firm's debt for different fee quotes.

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

## Proposed transaction

Let F be the face value of zero-coupon debt, A(T) the terminal asset value, and k Buffett's percentage fee expressed as a decimal.

Buffett pays F − A(T) when H < A(T) < F, and zero otherwise, where

`H = max(kF/(1+k), F − Z/k)`

and Z is the distress cost. The payment is restricted to states where the distress cost avoided exceeds the markup on the protection.

The fair value P is the discounted risk-neutral expected payoff. The premium at closing is (1+k)P. For each fee, choose F to maximise owner value:

`Owner PV = 100 − PV(taxes) − PV(distress) − kP`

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

The model reports a gain of **$17.52 (24.2%)**, mainly from lower taxes, with additional distress savings net of Buffett's $5.11 fee. Debt proceeds fund the premium and an immediate distribution to the owner.

## Fee sensitivity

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

The proposed contract adds value at every tested fee. As the fee increases, the optimal debt face falls and the protection becomes more selective.

## Assumptions and limitations

- Valuations use the risk-neutral distribution; terminal cash flow scenarios use the physical asset drift.
- The model assumes full debt-face deductibility, untaxed protection payments and a default-free counterparty.
- The debt issue depends on Buffett honouring the contract; collateral or a suitable guarantee would be needed to mitigate counterparty risk.
- The results are conditional on the class model and are not a general claim about real-world tax treatment.

## Project files

- `Mini Project 6 - Deal Sheet.pdf` — one-page transaction terms, valuation, fee sensitivity and cash flow comparison.
- `Mini Project 6 - Excel Model.xlsx` — supporting valuation model and calculations.
