# Structured credit — Cash flows of a collateralized debt obligation (CDO)

[Open CDO simulation](https://cdo-waterfall-hr.vercel.app/) · [All valuation projects](../../README.md)

[IEEE paper](paper/cdo_paper.pdf) · [Simulation code](cdo_simulation.py) · [Server code](server.py)

The model calculates quarterly payments for 10 bonds in 1,000 cases. The pool has a face value of $100 million. The simulation covers 20 quarters. [Part 2](../04-cdo-lintner-valuation/README.md) uses the same cases to calculate tranche values for a different deal.

## Quick start

1. Install Python 3.12.
2. Open a terminal in the root directory of the repository.
3. On macOS or Linux, use these commands in sequence.

```sh
cd projects/03-cdo-simulation
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python server.py
```

4. Open [Structured credit](http://127.0.0.1:8177/).
5. Select **Waterfall**.
6. Set **Case** to 121.

Two bonds default in case 121. The pool supplies $115.03 million. Class A receives $22 million, Class B receives $12 million and equity receives $81.03 million.

To stop the server, push **Ctrl+C** in the terminal.

## Scenario comparison

1. Select **Pool**.
2. Select the bar for zero defaults.

The initial simulation has 253 cases with zero defaults.

3. Select **Stress tests**.
4. Select **Equal principal**.
5. Select **Cases**.
6. Select **Note shortfall only**.

With equal principal payments, the payment due on the notes is $1.70 million in the first quarter. The pool can supply a maximum of $1.50 million in that quarter. Class B has a shortfall in all 1,000 cases.

**Edit assumptions** gives access to the default probability, loss rate, correlation, coupon, note amounts, recovery method and principal schedule. A reload removes the custom scenario. The dashboard can export all cases, selected cases, a quarterly schedule or a scenario comparison.

## Deal structure

All amounts in the tables are in millions of U.S. dollars.

| | Collateral (each of 10 bonds) | Class A | Class B | Equity |
| --- | --- | --- | --- | --- |
| Face / notional | 10 | 20 | 10 | Residual |
| Coupon (annual, paid quarterly) | 6% | 2% | 4% | Residual |
| Principal | Quarter 20 | Quarter 20 | Quarter 20 | Residual |
| Priority | — | 1st | 2nd | 3rd |

The annual conditional default probability is 4%. Loss given default (LGD) is 60%. The correlation between the underlying normal variables is 0.20. The mean correlation between default dates is approximately 0.172.

## Simulation method

1. NumPy uses the PCG64 generator with seed 61032026. The inverse normal distribution function converts 10,000 uniform draws to normal draws.
2. The model subtracts the column means. A Cholesky transformation gives a mean of zero and a variance of one for each column. The columns have zero correlation at this step.
3. A second Cholesky transformation gives a correlation of 0.20 between each pair of columns.
4. The default time is `τ = ln(u) / ln(1 − PD)`. Here, `u = Φ(z)` and `PD` is the annual conditional default probability.
5. The bond pays each amount in full before default. From the default quarter, it pays 40% of each scheduled amount. This rule includes the principal.
6. Class A has first priority. Class B receives the next payment. Equity receives the remainder. No unpaid amount goes to the next quarter.

The symbol `C` is the available cash for one quarter. The symbols `P_A` and `P_B` are the amounts due.

```text
A = min(C, P_A)
B = min(C − A, P_B)
Equity = C − A − B
```

## Results for 1,000 cases

| Total cash over 5 years | Collateral | Class A | Class B | Equity |
| --- | ---: | ---: | ---: | ---: |
| Promised | 130.00 | 22.00 | 12.00 | — |
| Mean | 117.05 | 22.00 | 12.00 | 83.05 |
| Standard deviation | 12.00 | 0.00 | 0.00 | 12.00 |
| 5th percentile | 94.60 | 22.00 | 12.00 | 60.60 |
| Median | 122.20 | 22.00 | 12.00 | 88.20 |
| Minimum | 70.30 | 22.00 | 12.00 | 36.30 |

The mean is 1.853 defaults per case. The theoretical mean is 1.846. The five-year default frequency is 18.53%. The theoretical probability is 18.46%.

If all bonds default before the first payment, the pool supplies 0.60 in each of the first 19 quarters. It supplies 40.60 at maturity. The payment due on the notes is 0.20 in each of the first 19 quarters. It is 30.20 at maturity. Thus, equity absorbs all losses under these assumptions.

A change in correlation from 0.20 to 0.60 decreases the fifth percentile of equity cash from 60.60 to 39.98. The mean changes from 83.05 to 83.11.

![Number of defaults](paper/figures/01_default_count.png)

![Distributions of total cash](paper/figures/04_cash_distributions.png)

![Equity sensitivities](paper/figures/08_sensitivity_equity.png)

## Alternative assumptions

| Change | Result |
| --- | --- |
| Gaussian correlation of 0.2307 | Mean correlation of default dates of 0.200 and mean equity cash of 82.99 |
| One payment of 40% of face at default | Class B shortfall in 0.5% of cases |
| Equal quarterly principal payments | Class B shortfall in 100% of cases |
| Constant annual hazard rate of 4% | Mean equity cash of 83.22 |

## Tests and report

1. In the project directory, activate the Python environment.
2. Use `python -m unittest -v test_desk` to check the model and the dashboard calculations.
3. To prepare the report for case 121, use `python cdo_simulation.py --case 121`.

The case number can be 1 through 1,000. The script writes default dates, cash flows, case totals, sensitivity results and nine charts to `results/`. The report uses NumPy and Matplotlib.

To make the [paper](paper/cdo_paper.pdf) from the [source file](paper/cdo_paper.tex), use `tectonic cdo_paper.tex` in the `paper` directory. The paper uses the IEEEtran conference format and the figures in `paper/figures`.
