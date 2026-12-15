# Farmer Brown — Corn hedge

[Hedge exhibits](figures/) · [All valuation projects](../../README.md)

Harsh Raj and Ayush Shah

## Quick start

1. Install Python 3.
2. Open a terminal in the root directory of the repository.
3. Use these commands to start the server.

```sh
cd projects/05-farmer-brown-hedge
python3 -m http.server 8179 --bind 127.0.0.1
```

4. Open [Corn hedge](http://127.0.0.1:8179/).

## Example

1. Select **Reset** to load **Regional drought**.
2. Set **Short futures** to 1,000,000 bushels.
3. Increase the futures price from $5.80 to $7.
4. Compare the profit with and without the hedge.
5. Select **Reset** to restore the initial case.

At $7 per bushel, the crop gives a profit of $85,000 without a hedge. The hedge gives a loss of $1,103,693. The short position exceeds the crop by 700,000 bushels. Each $1 price increase above the highest put strike decreases profit by $700,000.

## Dashboard calculations

The calculator uses one harvest. The six example cases specify the crop, futures price, local basis and insurance payment. A change to the crop size does not change the insurance event.

The local price is the sum of the futures price and the basis. Crop revenue minus $2 million in prepaid costs gives the profit without a hedge. The short futures position pays $4 minus the final price for each bushel.

Each put pays the positive difference between the strike and the final futures price. The bundle includes all four puts and the drought policy. The premium is $1.17 million.

The initial futures cost is $18,693. Set the cost for your position in **Futures costs**. The cost is zero if the short position is zero. The calculator does not simulate daily margin calls or forced closeouts.

**Export prices** gives 121 prices from $2 to $8 per bushel in $0.05 steps. The CSV file gives the futures price in dollars per bushel. It gives cash amounts in millions of dollars. **Study results** shows the original estimates and five figures.

## Tests

1. Push **Ctrl+C** to stop the server.
2. Install Node.js 20 or a later version.
3. In the project directory, use `node --test test.mjs`.

## Purpose and data limits

The study compares strategies to decrease the variance of profit from a corn harvest. The comparison includes production risk, drought, basis risk and margin costs.

The repository contains five figures. It does not contain the original simulation code or the full report. The figures show the principal risk comparisons and the selected positions. The available files are insufficient to reproduce all costs, random seeds and percentile estimates.

## Test results

The selected hedge includes 310,000 bushels of short July futures, put options and one regional drought policy. The futures are over-the-counter (OTC) contracts.

The standard deviation (SD) of profit decreases from $0.934 million to $0.478 million. This change gives a decrease of approximately 74% in variance. Mean profit decreases from $1.42 million to $1.11 million.

The unit for profit and SD is one million U.S. dollars. The abbreviation `k` means one thousand bushels.

| Strategy | SD | Mean profit | First percentile |
| --- | ---: | ---: | ---: |
| Unhedged | 0.934 | 1.42 | −1.37 |
| Benchmark, short 1m bu exchange futures | 1.038 | 1.40 | −2.59 |
| Exchange, 370k futures + puts + policy | 0.479 | 1.13 | −0.49 |
| **OTC, 310k futures + puts + policy** | **0.478** | **1.11** | **−0.52** |
| No margin, 855k puts + policy | 0.482 | 1.08 | −0.52 |

### Put options in the selected OTC hedge

| Strike per bushel | Bushels |
| ---: | ---: |
| $3.60 | 25,000 |
| $4.00 | 50,000 |
| $4.60 | 20,000 |
| $5.20 | 465,000 |

## Model inputs

| Item | Assumption |
| --- | --- |
| Planned harvest | 1 million bushels |
| July corn futures | $4 per bushel on the Chicago Board of Trade |
| Initial funds | $5 million in cash and loans |
| Prepaid costs | $2 million |
| Reserve | $1 million |
| Available funds for the hedge | $2 million |
| Annual volatility | 25% |
| Period | 113 trading days, approximately 0.45 years |
| Regional drought probability | 8% |
| Probability of local drought only | 2% |
| Yield in a drought | Uniform distribution from 10% to 50% of the planned harvest |
| Yield in a normal year | Mean 100%, SD 10%, limits 60% and 125% |
| Correlation of yield with price shocks | −0.3 in a normal year |
| Basis per bushel | Normal distribution with a mean of −$0.25 and an SD of $0.10 |
| Basis adjustment in a drought | +$0.20 per bushel |

The model selects a day from day 51 through day 113 for the regional crop report. The log price jump has a normal distribution with a mean of 0.25 and an SD of 0.08. The model adjusts the drift to keep the expected futures price constant.

## Contract terms

- The policy costs $500,000. It pays $3 million in a regional drought. In a local drought only, the payment probability is 50%.
- The margin for exchange futures is $0.25 per bushel. The cost is $0.005 per bushel. The funding rate is 5%. The first margin breach causes a closeout.
- OTC futures have a $2 million credit line. The annual fee is 1.5%. The rate on withdrawals is 8%. The farmer uses available cash at 5% after the credit limit. The spread is $0.01 per bushel.
- The model uses puts and calls at the four strikes in the table. The premium at harvest is 110% of the expected payoff.
- Each futures or option position has a limit of 1 million bushels. The increment is 5,000 bushels.

## Method

The study reports 100,000 seasons for selection and 100,000 separate seasons for tests. The seeds are 6103 and 2026. The results table gives the test results.

The harvest quantity is `Q`. The final futures price is `F_T`. The local cash price is `S = F_T + basis`. The initial futures hedge is `h* = Cov(QS, F_T) / Var(F_T)`.

With fixed output and zero basis risk, this formula gives 1 million bushels. The full search uses three initial positions. It includes options, futures, insurance, daily funding costs and forced closeout. The result is an approximate optimum.

## Interpretation

A drought can decrease the crop and increase the price at the same time. A short position for the full crop can then exceed the available harvest. With futures alone, the reported optimum is approximately 305,000 bushels.

Insurance alone decreases variance by approximately 37%. The reported decrease in mean profit is $0.23 million.

For the same positions, the reported closeout frequency is 1.17% on the exchange and zero for OTC contracts. The reported OTC costs are $18,693. The option and insurance premiums total $1.17 million.

The hedge without margin has an SD less than 1% above the selected OTC hedge. Basis risk remains. In a local drought only, the reported fifth percentile of profit is −$2.13 million.

## Figures

The stress tests keep the original positions. The final figure shows the results of a new selection for each set of assumptions.

![Profit distributions](figures/01_profit_distribution.png)

![Drought seasons](figures/02_drought_seasons.png)

![Risk attribution](figures/03_risk_attribution.png)

![Stress tests](figures/04_stress_tests.png)

![Full reselection](figures/05_full_reselection.png)
