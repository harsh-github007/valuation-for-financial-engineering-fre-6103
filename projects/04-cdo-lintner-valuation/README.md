# Tranche valuation with the Lintner model

[Open Tranche valuation](https://tranche-valuation-hr.vercel.app/) · [All valuation projects](../../README.md)

[IEEE research note](paper/valuation.pdf) · [Valuation code](cdo_valuation.py) · [Excel workbook](CDO_Part2_Lintner_Valuation.xlsx)

The [cash flow study](../03-cdo-simulation/README.md) follows the payment waterfall. This companion project prices a different deal on the same 1,000 paths and tests the economics of selling notes at par. The source model and workbook are by Arnav Srivastava and Harsh Raj.

## Quick start

From the repository root, run these commands with Python 3.12 installed.

```sh
cd projects/04-cdo-lintner-valuation
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python server.py
```

Open [Tranche valuation](http://127.0.0.1:8178/). Stop the local server with Ctrl+C. Run `python -m unittest -v test_valuation` in the project folder to verify the baseline, value conservation, sizing boundary, constraints and input checks.

1. **Valuation** compares expected discounted receipts with model prices. Change the pool yield, risk-free rate, Class B terms or credit assumptions and reprice the deal.
2. **Class B sizing** scans $250,000 increments up to the smaller of collateral face and pool price less Class A face. Set a shortfall cap and optionally require Class B to be worth at least par. Apply a candidate to inspect its risk allocation.
3. **Cases** filters the fixed paths by missed payments and sorts by residual PV. CSV downloads cover valuations, candidate structures and selected paths.
4. **Method** explains the risk charge and the par issuance assumption. All rates are model inputs. No live prices or ratings are inferred.

## Deal structure

| | Collateral (each of 10 bonds) | Class A | Class B | Residual |
| --- | --- | --- | --- | --- |
| Face / notional | $10 MM | $15 MM | $30 MM | What is left |
| Coupon (annual, paid quarterly) | 6% | 4.5% | 5.5% | Residual |
| Principal | Quarter 20 | Quarter 20 | Quarter 20 | Residual |
| Priority | — | 1st | 2nd | 3rd |

Carried over from Part 1: 4% annual default probability, 60% LGD under the BIS defaultable bond model, correlation 0.20 applied to the normals, and the same 1,000 moment-matched cases (seed 61032026). The collateral is priced at a 9% yield. Both the 9% yield and the 4% risk-free rate are compounded quarterly.

## Methodology

1. **Present values.** Each class's quarterly cash in each case is discounted at the risk-free rate: `PV = Σ X_k / (1 + 0.04/4)^k`. The pool is the sum of the three classes.
2. **The market is the collateral pool.** The CDO holds only the ten bonds, so the pool plays the role of the market portfolio. Its price is observed (the bonds at 9%) and its cash flows are simulated.
3. **Price of risk.** `λ = (E[PV_M] − P_M) / Var(PV_M)`: the gap between the pool's expected PV at 4% and its market price, per unit of variance.
4. **Lintner value.** `V_i = E[PV_i] − λ · Cov(PV_i, PV_M)`. Because the classes add up to the pool, their values add up to the collateral price exactly.
5. **Default indicator.** A note is in default in a case if it is paid less than promised in any quarter.

The script stops with an error if any check fails. The class values must add to the collateral price and every dollar of pool cash must be allocated. λ recovered bond by bond must agree with the pool's λ. A zero default probability must give a zero covariance matrix, and a class that is never short must be valued at its promised cash discounted at 4%.

## Results (USD millions)

| | Class A | Class B | Residual | Total |
| --- | ---: | ---: | ---: | ---: |
| Notional / bank's investment* | 15.00 | 30.00 | 43.03 | 88.03 |
| Expected PV at 4% | 15.34 | 32.03 | 50.94 | 98.30 |
| Cov(PV, pool) | 0.00 | 0.00 | 98.80 | 98.80 |
| Risk charge λ·Cov | 0.00 | 0.00 | 10.28 | 10.28 |
| **Lintner value** | **15.34** | **32.03** | **40.66** | **88.03** |
| Expected return at Lintner value | 4.00% | 4.00% | 9.46% | 6.59% |

\* Residual: collateral cost less the proceeds of selling A and B at par.

- **Price of risk.** The bonds are worth $88.03 MM at 9% but $98.30 MM in expectation at 4%. The market charges $10.28 MM for the pool's risk, so λ = 0.1040 per $MM.
- **No observed base-case shortfalls.** Under the BIS rule a defaulted bond still pays 40% of its schedule, so A and B are paid in full in all 1,000 cases. Both are worth more than par, and a fair coupon on either would be 4.00%.
- **The residual carries all the risk.** It has a beta of 1 to the pool and takes the full $10.28 MM charge. The bank pays $43.03 MM for a residual worth $40.66 MM, a loss of $2.37 MM that equals the excess value handed to the noteholders.
![Present value of each class](paper/figures/02_pv_distributions.png)
![Expected PV and Lintner value](paper/figures/03_value_bridge.png)

## The Class B sizing boundary

The bank pays the model price for collateral, sells the two notes at par and retains equity. Its gain is `(N_A − V_A) + (N_B − V_B)`. With Class A fixed at $15 million, the baseline scan includes 293 candidates from zero to $73 million.

| Class B face ($m) | Class B value ($m) | B shortfall rate | Bank gain ($m) |
| ---: | ---: | ---: | ---: |
| 0 | 0 | — | −0.338 |
| 30 | 32.030 | 0.0% | −2.368 |
| 67 | 66.674 | 16.2% | −0.012 |
| 67.25 | 66.817 | 31.3% | +0.094 |

With exactly three defaults, $68.06125 million remains for Class B at maturity after paying Class A. Increasing B face from $67 million to $67.25 million takes the final payment above that amount. All 151 three-default cases then miss a payment.

Under a 5% B shortfall cap and zero observed A misses, the best grid point issues no B. The bank still loses $0.338 million on A. A positive gain in this experiment requires investors to pay more than the notes’ combined model value. The optimiser does not assume those prices are executable.

![Structure scan](paper/figures/04_structure_scan.png)

## Running the model

```bash
pip install -r requirements.txt
python cdo_valuation.py
```

The run prints every number in the paper and writes `results_part2/` (ignored by git). That folder holds case-level PVs and default indicators, the scheduled waterfall, the structure scan, `results.json` and five charts. `cdo_valuation.py` imports the Part 1 model, so `cdo_simulation.py` is included here unchanged from [Project 3](../03-cdo-simulation/cdo_simulation.py).

The Excel workbook rebuilds the model with live formulas. The fixed normals are pasted as values. Everything after them recalculates when an input on **Inputs** changes: the Cholesky factor, default dates, collateral cash, waterfall, PVs, default indicators, covariance, λ and the Lintner values. The bonus scan is computed in Python and pasted into **Optimization**. You can check any row live by entering that Class B size on **Inputs**.

Rebuild the [IEEE-format note](paper/valuation.tex) with `tectonic valuation.tex` in the paper directory.
