# Credit Desk — Comparison of two loans

[Open Credit Desk](https://credit-desk-hr.vercel.app/) · [All valuation projects](../../README.md) · [Excel workbook](MINI-PROJECT%20THE%20TWO-LOAN%20COMPARISON_hr2917%20v1.0.xlsx)

The two loans give the borrower $5,000 for 24 months. The bank names and rates come from the workbook. The rates are examples.

Chase costs less through month 10. Wells Fargo costs less from month 11. The difference at month 24 is **$57.23**.

## Quick start

1. Install Python 3.
2. Open a terminal in the root directory of the repository.
3. Use these commands to start the local server.

```sh
cd projects/01-two-loan-comparison
python3 -m http.server 8175 --bind 127.0.0.1
```

4. Open [Credit Desk](http://127.0.0.1:8175/).
5. Select **Compare**.
6. Set the payoff month to 10.
7. Change the payoff month to 11.
8. Compare the costs.

To stop the server, push **Ctrl+C** in the terminal.

## Dashboard functions

| View | Procedure |
| --- | --- |
| Compare | Set the cash amount, term, interest rates and fees. Select the payoff month. |
| Repayment | Set the monthly budget. Compare extra payments with the original schedule. |
| Schedule | Set the discount rate. Compare the payoff balance with the present value of future payments. |
| Lender | Select a cell in the stress table. Check the funding rate and the default rate. |
| Scenarios | Select one of nine examples. Change the inputs. Save the case with a new name. |
| CIBIL impact | Select one of five examples. Change the payment status for a month. |

The dashboard can export schedules, cases and portfolio cash flows to CSV files. The browser keeps your cases in local storage for each site. A new case replaces inputs that you did not save. A reset keeps the saved cases.

Before you remove browser data, export your cases.

## Workbook results

| Metric | Chase | Wells Fargo |
| --- | ---: | ---: |
| Annual contract rate | 10% | 7% |
| Financed fee | $0.00 | $100.00 (2%) |
| Opening balance | $5,000.00 | $5,100.00 |
| Monthly payment | $230.72 | $228.34 |
| Total payments | $5,537.39 | $5,480.16 |
| Interest | $537.39 | $380.16 |
| Interest and fee | $537.39 | $480.16 |
| Nominal annual borrowing rate including fee | 10.00% | 8.96% |

Sheet 4 contains the executive summary. Sheets 1, 2 and 3 contain the payment schedules, payoff calculations and lender calculations. The dashboard uses the full precision of the calculated payments before it rounds the results for display.

## Borrower calculations

The lender adds the fee to the principal. The borrower receives the same cash amount for each offer.

| Symbol | Definition |
| --- | --- |
| `P` | Principal with the fee |
| `r` | Annual contract rate as a decimal divided by 12 |
| `n` | Number of monthly payments |

The monthly payment is `P × r / (1 − (1 + r)^−n)`. If `r` is zero, the payment is `P / n`. The annual percentage rate (APR) is 12 times the monthly yield on the actual borrower cash flows.

The borrower pays the balance immediately after the selected payment. The model has no prepayment penalty. The cost is the full fee plus interest to that date. At month 24, a Wells Fargo fee of approximately $153.26 gives equal costs.

The payoff calculation uses a different comparison. It compares the balance with the present value (PV) of the remaining payments. At a 10% annual discount rate, the two amounts are equal for Chase. Before maturity, the PV of the remaining Wells Fargo payments is less than the balance.

Extra payments decrease principal. A payment cannot exceed the amount due. The budget calculation assumes the same loan terms and excludes credit approval.

The refinance calculation uses the original balance after the selected payment. It includes the new fee in the principal. The maturity date stays the same. The model compares the remaining payments without a discount.

## Lender calculations

The lender supplies $5 million for 1,000 loans. The annual funding rate is 2%. Each month, 0.5% of the initial monthly pool defaults and 1% prepays. These events are mutually exclusive.

- A borrower in default makes no payment that month. The initial recovery rate is zero.
- The model applies the recovery rate to the principal at the start of the month. The recovery can occur after maturity.
- A borrower who prepays makes the usual payment first. The borrower then pays the balance.

The PV of receipts is **$5,050,507.65**. After the initial advance, the net present value (NPV) is **$50,507.65**. The lender calculation uses the full term for all payoff slider positions.

The bisection method gives zero NPV at a monthly default rate of approximately **0.5886%**. The other inputs stay constant. The stress table shows NPV as a percentage of the advance.

## CIBIL impact

The India examples use rupees. They include payments on time, late payments, missed payments, card repayments and credit applications. Credit utilization is the total card balance divided by the total credit limit.

The dashboard does not request a credit report or calculate a score. It excludes these inputs from saved cases and exports.

[TransUnion CIBIL score factors](https://www.cibil.com/freecibilscore) · [Credit enquiries](https://www.cibil.com/blog/walk-through-reading-accounts-enquiries-sections-in-your-cibil-report)

## Tests

1. Install Node.js 20 or a later version.
2. In the project directory, use this command.

```sh
node --test model.test.mjs
```

The tests check the workbook results, fee limits, early payments, refinancing, recoveries and default rates.
