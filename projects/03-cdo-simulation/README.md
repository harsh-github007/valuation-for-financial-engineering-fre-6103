# Structured credit — CDO cash flow simulation

[Open CDO simulation](https://cdo-waterfall-hr.vercel.app/) · [All valuation projects](../../README.md)

A $100 million bond pool backs two notes. How much cash reaches each note and the equity holder when borrowers default together? This simulation follows 10 bonds through 20 quarterly payments in 1,000 reproducible cases.

[Read the IEEE-format paper](paper/cdo_paper.pdf) · [Simulation code](cdo_simulation.py) · [Interactive server](server.py)

## Quick start

Run these commands from the repository root with Python 3.12 installed.

```sh
cd projects/03-cdo-simulation
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python server.py
```

Open [Structured credit](http://127.0.0.1:8177/). The server binds to localhost and uses NumPy for the calculations. Matplotlib generates the standalone report figures. Stop the server with Ctrl+C.

## Explore the simulation

1. **Pool** shows the number of defaults in each case and distributions of total cash. Select the zero-default bar to see all 253 such cases in the base pool.
2. **Waterfall** opens on case 121. Two bonds default. Over five years the pool pays $115.03 million, allocated to Class A ($22 million), Class B ($12 million) and equity ($81.03 million). Select a quarter to see the split.
3. **Stress tests** compares the base pool with six alternatives using the same underlying draws. Select a row to apply it. Under equal quarterly principal the notes require $1.70 million in the first quarter. The base collateral can generate at most $1.50 million that quarter, so Class B always falls short.
4. **Cases** filters outcomes by number of defaults or note shortfall. Sort by lowest equity, then select a case to inspect its payments.

Use **Edit assumptions** to change default probability, loss severity, Gaussian correlation, collateral coupon, note amounts, recovery and repayment timing. The custom scenario lasts until the page reloads. Export all cases, selected cases, a quarterly schedule or the scenario comparison as CSV. Amounts are undiscounted USD millions. [Part 2](../04-cdo-lintner-valuation/README.md) addresses valuation.

## Verification

Run `python -m unittest -v test_desk` from this directory. Tests check the original model invariants, case 121, zero defaults, alternative repayment and recovery rules, invalid inputs and the allocation of quarterly cash across all 1,000 paths.

## Deal structure

| | Collateral (each of 10 bonds) | Class A | Class B | Equity |
| --- | --- | --- | --- | --- |
| Face / notional | $10 MM | $20 MM | $10 MM | Residual |
| Coupon (annual, paid quarterly) | 6% | 2% | 4% | Residual |
| Principal | Quarter 20 | Quarter 20 | Quarter 20 | Residual |
| Priority | — | 1st | 2nd | 3rd |

Credit inputs: annual default probability 4%, LGD 60%, and a "correlation" of 0.20 between default dates. The waterfall pays Class A, then Class B, then the bank's equity each quarter, with no carry-forwards.

## Methodology

1. **Fixed random numbers.** 1,000 × 10 uniform draws turned into standard normals (`=NORM.INV(RAND(),0,1)`), frozen with seed 61032026.
2. **Moment matching.** Demean and whiten with the sample Cholesky factor, so each column has mean 0 and variance 1 and the columns are uncorrelated.
3. **Correlation.** Multiply by the Cholesky factor of a 10 × 10 matrix with 0.20 off the diagonal.
4. **Default dates.** `τ = ln(u) / ln(1 − PD)` with `u = Φ(z)`.
5. **Bond cash flows: BIS defaultable bond model**. Payments before default are paid in full; every scheduled payment from the default quarter on, coupons and principal, is paid at `1 − LGD = 40%`.
6. **Waterfall.** `A = min(TCF, promised A)`, `B = min(TCF − A, promised B)`, `Equity = TCF − A − B`.

The script checks itself and stops with an error if moment matching, cash allocation, the zero-default case, or the BIS example (55, 22, 22, 22, 422) fails.

## Results (1,000 cases, USD millions)

| Total cash over 5 years | Collateral | Class A | Class B | Equity |
| --- | ---: | ---: | ---: | ---: |
| Promised | 130.00 | 22.00 | 12.00 | — |
| Mean | 117.05 | 22.00 | 12.00 | 83.05 |
| Standard deviation | 12.00 | 0.00 | 0.00 | 12.00 |
| 5th percentile | 94.60 | 22.00 | 12.00 | 60.60 |
| Median | 122.20 | 22.00 | 12.00 | 88.20 |
| Minimum | 70.30 | 22.00 | 12.00 | 36.30 |

- **Defaults:** 1.853 per case on average (theory 1.846); 18.53% of bonds default within five years (theory 18.46%).
- **Classes A and B are paid in full in every case.** Under the BIS rule, even if all ten bonds default the pool still pays $0.60 MM a quarter and $40.6 MM at maturity, against $0.20 MM and $30.2 MM owed to the notes. All default risk sits with the bank's equity.
- **Sensitivities:** default probability, LGD and the collateral coupon move the average equity payout; higher correlation changes the sample mean only slightly but lowers equity's 5th percentile from $60.6 MM (ρ = 0.20) to $40.0 MM (ρ = 0.60).

![Number of defaults](paper/figures/01_default_count.png)
![Distributions of total cash](paper/figures/04_cash_distributions.png)
![Equity sensitivities](paper/figures/08_sensitivity_equity.png)

## Modelling choices

| Choice | Base case | Alternative tested |
| --- | --- | --- |
| Correlation 0.20 | Applied to the normals; default dates correlate at 0.172 | Normal input 0.2307 gives default dates 0.200: equity mean 82.99 vs 83.05 |
| Recovery | BIS: 40% of every payment after default | One-time 40% par recovery: Class B short in 0.5% of cases |
| PAC schedule | None given, so principal at quarter 20 (assumption) | Even quarterly pay-down: Class B short in every case |
| Default probability | Conditional annual probability, `ln(u)/ln(1 − PD)` | PD as hazard rate: equity mean 83.22 |

## Running the model

```bash
pip install -r requirements.txt
python cdo_simulation.py --case 121
```

`--case` selects any case from 1 to 1,000 and prints its bond-by-bond cash flows and waterfall. The run writes `results/` (ignored by git) with default dates, case totals, quarterly averages, sensitivities, alternative readings, `results.json`, and the nine charts used in the paper.

## Paper

The [four-page paper](paper/cdo_paper.pdf) uses the IEEEtran conference layout. To rebuild it from [LaTeX](paper/cdo_paper.tex), run `tectonic cdo_paper.tex` inside the `paper` directory. Its nine figures are in `paper/figures`. The standalone simulation writes new figures to `results/charts` without changing those included in the paper.
