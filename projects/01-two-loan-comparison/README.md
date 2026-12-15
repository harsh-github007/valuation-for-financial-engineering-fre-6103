# Credit Desk — Two-Loan Comparison

[Open Credit Desk](https://credit-desk-hr.vercel.app/) · [All valuation projects](../../README.md)

How long does a lower interest rate take to earn back a financed fee? In the [original workbook](MINI-PROJECT%20THE%20TWO-LOAN%20COMPARISON_hr2917%20v1.0.xlsx), Chase costs less through month 10. Wells Fargo first costs less in **month 11** and saves **$57.23** over 24 months.

The browser app lets you change both offers and see how the answer changes. The bank names and rates come from the workbook and are illustrative.

## Quick start

From the repository root, run the following commands with Python 3 installed.

```sh
cd projects/01-two-loan-comparison
python3 -m http.server 8175 --bind 127.0.0.1
```

Open [Credit Desk](http://127.0.0.1:8175/) in a modern browser. The app runs locally without a package install, login or API key. Stop the server with Ctrl+C.

To check the baseline, move the payoff slider from month 10 to 11. Then open **Scenarios**, load **Higher origination fee** and see whether the lower rate still wins at maturity.

## Using the app

| View | What to try |
| --- | --- |
| Compare | Edit the principal, term, rates and financed fees. Select a month on the chart to see the cheaper offer and the fee that would make both offers cost the same. |
| Repayment | Set a monthly budget, add recurring principal payments or pay a lump sum. Compare payoff dates and interest savings. Test refinancing separately at the original maturity. |
| Schedule | Change the discount rate to compare paying off the loan now with continuing it. Export monthly balances, principal, interest and discounted remaining payments. |
| Lender | Stress the second offer. Select a funding and default rate in the grid, change recovery assumptions and export expected cash flows. |
| Scenarios | Load one of nine examples, save a variation, restore a previous case or export examples and personal cases separately. |
| CIBIL impact | Explore five Indian credit examples in rupees. Change individual payment months, card balances, planned payments and lender enquiries. |

Loading a case replaces unsaved loan inputs. Saved cases stay in local storage for the current browser and site. Reset restores the workbook inputs and keeps saved cases. Export a CSV before clearing browser data.

## Workbook baseline

Both offers provide $5,000 in cash with 24 monthly payments. Fees are added to principal at origination.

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

The workbook remains unchanged. Start with **Sheet 4 — Executive Summary**. Sheets 1, 2 and 3 cover amortization, early payoff and bank valuation respectively. The app calculates independently of Excel and rounds only for display and export.

## Calculation notes

### Borrower

For financed principal `P`, monthly contract rate `r` and term `n`, the monthly payment is `P × r / (1 − (1 + r)^−n)`. At zero interest the payment is `P / n`. The displayed APR annualizes the monthly cash-flow yield on the cash received by multiplying it by 12.

**Compare** assumes settlement immediately after the selected payment without a penalty. Cost equals cumulative interest plus the full financed fee. At month 24 the second offer would tie the first at a fee of about $153.26.

**Schedule** asks a separate question. Is the outstanding balance smaller than the discounted value of the remaining payments? At the default 10% annual discount rate, the two values match for Chase. Continuing Wells Fargo costs less in present value before maturity.

Extra payments reduce principal and are capped at the amount owed. Refinancing starts from the original scheduled balance, finances the new fee and compares remaining nominal payments. The budget estimate assumes the same contract terms and excludes credit approval constraints.

### Lender

The baseline pool advances $5 million across 1,000 loans at a 2% annual funding rate. Monthly defaults of 0.5% and prepayments of 1% apply to the opening pool as mutually exclusive events. The model uses fractional expected counts.

- Defaulting loans make no current payment. Recovery is zero by default. When enabled, a fraction of opening principal arrives after the specified delay, even beyond maturity.
- Prepaying borrowers make the scheduled payment and settle the remaining balance.
- Discounted receipts total **$5,050,507.65**, giving **$50,507.65 NPV** after the initial advance. The model uses the full contract term independently of the borrower payoff slider.
- Bisection finds the monthly default rate at zero NPV, about **0.5886%** in the baseline. It holds all other assumptions constant. The stress grid reports NPV divided by cash advanced.

### CIBIL impact

The separate India exercise covers on-time payments, late and missed instalments, card paydown and multiple applications. Card utilisation equals the total balance divided by total limits. The examples follow TransUnion CIBIL’s [score factors](https://www.cibil.com/freecibilscore) and [guide to enquiries](https://www.cibil.com/blog/walk-through-reading-accounts-enquiries-sections-in-your-cibil-report).

The exercise provides qualitative guidance. It never requests a credit report or predicts score points. Its inputs stay outside loan pricing, saved cases and CSV exports.

## Tests

With Node.js 20 or later, run the following command from the project folder.

```sh
node --test model.test.mjs
```

The tests cover workbook values, payoff timing, fee limits, accelerated repayment, refinancing, portfolio cash flows, delayed recovery, default thresholds and boundary cases.
