# Tranche valuation with the Lintner model

[Open Tranche valuation](https://tranche-valuation-hr.vercel.app/) · [All valuation projects](../../README.md)

[IEEE research note](paper/valuation.pdf) · [Model code](cdo_valuation.py) · [Excel workbook](CDO_Part2_Lintner_Valuation.xlsx)

This model uses the 1,000 cases from [Part 1](../03-cdo-simulation/README.md). The [simulation code](../03-cdo-simulation/cdo_simulation.py) generates these cases. The two notes have different principal amounts and coupons in this study. Arnav Srivastava and Harsh Raj prepared the source model and the workbook.

## Quick start

1. Install Python 3.12.
2. Open a terminal in the root directory of the repository.
3. On macOS or Linux, use these commands in sequence.

```sh
cd projects/04-cdo-lintner-valuation
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python server.py
```

4. Open [Tranche valuation](http://127.0.0.1:8178/).
5. Select **Valuation**.
6. Compare the expected present value (PV) with the Lintner value for each class.

To stop the server, push **Ctrl+C** in the terminal.

## Class B comparison

1. Select **Class B sizing**.
2. Set the maximum shortfall rate to 5%.
3. Check the best face amount.
4. Move the slider to $67 million.
5. Record the gain and the shortfall rate.
6. Move the slider to $67.25 million.
7. Compare the results with the values from step 5.

With **Require B value ≥ face**, the model selects only notes with a value at or above par.

In **Cases**, select a shortfall filter to see the applicable cases. The dashboard can export tranche values, candidate structures and selected cases as CSV files.

## Deal structure

| | Collateral (each of 10 bonds) | Class A | Class B | Residual |
| --- | --- | --- | --- | --- |
| Face / notional | $10 million | $15 million | $30 million | Residual |
| Coupon (annual, paid quarterly) | 6% | 4.5% | 5.5% | Residual |
| Principal | Quarter 20 | Quarter 20 | Quarter 20 | Residual |
| Priority | — | 1st | 2nd | 3rd |

The model uses an annual default probability of 4% and a loss given default of 60%. The correlation between the normal variables is 0.20. The random seed is 61032026.

The risk-free rate is 4%. The assumed yield on the collateral is 9%. Both rates use quarterly compounding.

## Method

The model discounts each quarterly cash flow at the risk-free rate. The result for each class in one case is `PV_i`. The sum for the three classes is `PV_M`.

The model discounts the promised collateral payments at the assumed yield to get the pool price `P_M`. The pool is the market proxy. The model uses the population variance and covariance of the simulated present values.

```text
PV_i = Σ X_i,k / (1 + 0.04/4)^k
λ = (E[PV_M] − P_M) / Var(PV_M)
Risk charge_i = λ × Cov(PV_i, PV_M)
V_i = E[PV_i] − Risk charge_i
```

In these equations, `X_i,k` is the payment to class `i` in quarter `k`. The symbol `λ` is the price of risk. The sum of the class values is equal to the pool price.

A note has a shortfall if any quarterly payment is less than the amount due. The numerical tolerance is `10⁻⁹` million dollars.

## Results

The unit for amounts is one million U.S. dollars. The covariance unit is the square of this amount.

| | Class A | Class B | Residual | Total |
| --- | ---: | ---: | ---: | ---: |
| Note principal or bank investment | 15.00 | 30.00 | 43.03 | 88.03 |
| Expected PV at 4% | 15.34 | 32.03 | 50.94 | 98.30 |
| Cov(PV, pool) | 0.00 | 0.00 | 98.80 | 98.80 |
| Risk charge λ·Cov | 0.00 | 0.00 | 10.28 | 10.28 |
| **Lintner value** | **15.34** | **32.03** | **40.66** | **88.03** |
| Yield on expected cash flows | 4.00% | 4.00% | 9.46% | 6.59% |

The price of risk is 0.1040 per million dollars. The two notes receive all payments in the 1,000 base cases. The residual has the full risk charge of $10.28 million. The results do not give a guarantee of payment in other cases.

![Present value of each class](paper/figures/02_pv_distributions.png)

![Expected PV and Lintner value](paper/figures/03_value_bridge.png)

## Class B limits

The bank buys the pool for $88.03 million. It sells the notes at par. The bank investment is the pool price minus the proceeds from both notes.

The residual has a value of $40.66 million. The bank investment is $43.03 million. The difference is a loss of $2.37 million. Class B accounts for $2.03 million of this loss.

The gain for the bank is `(N_A − V_A) + (N_B − V_B)`. The symbol `N` gives the face amount. The symbol `V` gives the model value.

The model keeps Class A at $15 million. The base grid has 293 Class B amounts from zero to $73 million in steps of $250,000.

| Class B face (USD millions) | Class B value (USD millions) | B shortfall rate | Bank gain (USD millions) |
| ---: | ---: | ---: | ---: |
| 0 | 0 | — | −0.338 |
| 30 | 32.030 | 0.0% | −2.368 |
| 67 | 66.674 | 16.2% | −0.012 |
| 67.25 | 66.817 | 31.3% | +0.094 |

With three defaults, $68.06125 million is available for Class B at maturity. At $67 million of face value, the last payment is less than this amount. At $67.25 million, the last payment exceeds this amount. The 151 cases with three defaults account for the difference of 15.1 percentage points.

With a 5% limit on Class B shortfalls, the best structure has no Class B note. Class A must receive all payments in all cases. The bank still has a loss of $0.338 million on Class A.

A positive gain requires investors to pay more than the model value of the two notes together. The model does not verify that investors will accept these prices.

![Structure scan](paper/figures/04_structure_scan.png)

## Verification

1. In the project directory, activate the Python environment.
2. Use `python -m unittest -v test_valuation` to check the calculations.
3. To prepare the complete results, use `python cdo_valuation.py`.

The tests check the base values, the Class B limit and the sum of the class values. The model compares the mean of ten bond estimates of `λ` with the pool estimate. The relative tolerance is 5%. The individual estimates can differ.

The script also checks for zero covariance at zero default probability. It compares Class A with the PV of its promised cash flows. The script writes results for each case, the payment schedule, the grid and five charts to `results_part2/`.

The workbook uses fixed normal draws. The **Optimization** worksheet contains results from Python. To check one amount, set the Class B principal on **Inputs**.

To make the research note from the [source file](paper/valuation.tex), use `tectonic valuation.tex` in the `paper` directory.
