# Valuation models

This repository contains six financial studies. Each study has an interactive dashboard. Four dashboards have public links. Use the local commands below for the corn hedge and debt protection.

## Dashboards on Vercel

[Open Credit Desk](https://credit-desk-hr.vercel.app/) · [Open Treasury Desk](https://treasury-desk-hr.vercel.app/) · [Open CDO simulation](https://cdo-waterfall-hr.vercel.app/) · [Open Tranche valuation](https://tranche-valuation-hr.vercel.app/)

Credit Desk, Treasury Desk, Corn hedge and Debt protection do the calculations in your browser. The two structured credit dashboards use Python functions on Vercel.

## Project guides

| Study | Model and results |
| --- | --- |
| [1. Credit Desk](projects/01-two-loan-comparison/README.md#quick-start) | Loan costs, early repayment and lender cash flows |
| [2. Treasury Desk](projects/02-zcb-yield-curve/README.md#quick-start) | Treasury prices, zero rates and portfolio risk |
| [3. CDO simulation](projects/03-cdo-simulation/README.md#quick-start) | Default dates and the sequence of payments to each class |
| [4. Tranche valuation](projects/04-cdo-lintner-valuation/README.md#quick-start) | Risk charges, tranche values and Class B principal |
| [5. Corn hedge](projects/05-farmer-brown-hedge/README.md#quick-start) | Futures, options and crop insurance |
| [6. Merton model](projects/06-merton-buffett-structured-transaction/README.md#quick-start) | Debt, distress costs and default protection |

## Check all six studies

Use Python 3.12, NumPy and Node.js 22. Run these commands in a virtual environment from the repository directory.

```sh
python -m pip install "numpy>=1.26,<3"
python -B check_studies.py
```

The checker runs each study in a separate process. It then prepares six sites in a temporary directory. It checks the files against their sources and imports both API handlers from the prepared sites. The check does not deploy a site.

## Local setup

Each dashboard guide contains the installation procedure and the test commands. NumPy is necessary for the two structured credit dashboards.

1. Open a terminal for each dashboard.
2. Go to the root directory of the repository.
3. Use the applicable command in the table.
4. Open the applicable local link.

| Dashboard | Command | Local preview |
| --- | --- | --- |
| Credit Desk | `python3 -m http.server 8175 --bind 127.0.0.1 --directory projects/01-two-loan-comparison` | [Loan comparison](http://127.0.0.1:8175/) |
| Treasury Desk | `python3 -m http.server 8176 --bind 127.0.0.1 --directory projects/02-zcb-yield-curve` | [Zero curve](http://127.0.0.1:8176/) |
| Structured credit | `python3 projects/03-cdo-simulation/server.py` | [CDO simulation](http://127.0.0.1:8177/) |
| Tranche valuation | `python3 projects/04-cdo-lintner-valuation/server.py` | [Class B sizing](http://127.0.0.1:8178/#size) |
| Corn hedge | `python3 -m http.server 8179 --bind 127.0.0.1 --directory projects/05-farmer-brown-hedge` | [Corn hedge](http://127.0.0.1:8179/) |
| Debt protection | `python3 -m http.server 8180 --bind 127.0.0.1 --directory projects/06-merton-buffett-structured-transaction` | [Debt protection](http://127.0.0.1:8180/) |

To stop a server, push **Ctrl+C** in its terminal.

## Deployment on Vercel

The Vercel command-line interface (CLI) must have access to the applicable project. A GitHub merge does not start a deployment.

1. Install Python 3.10 or a later version.
2. Install the Vercel CLI.
3. Sign in with `vercel login`.
4. Go to the root directory of the repository.
5. If the output directory already exists, select a different directory.
6. Use the command below to prepare the six sites.

```sh
python3 prepare_sites.py ../valuation-sites
```

The script puts the necessary files in six separate directories. The Excel files stay in the repository.

The project names for Corn hedge and Debt protection are examples. These two sites have no public deployment.

7. Check the site name and the project name in the table.
8. If you selected a different output directory, change the path in the command.
9. Use only the command for the site that you want to deploy.

| Site | Production command |
| --- | --- |
| Credit Desk | `vercel deploy ../valuation-sites/credit-desk --project credit-desk-hr --prod` |
| Treasury Desk | `vercel deploy ../valuation-sites/treasury-desk --project treasury-desk-hr --prod` |
| CDO simulation | `vercel deploy ../valuation-sites/cdo-waterfall --project cdo-waterfall-hr --prod` |
| Tranche valuation | `vercel deploy ../valuation-sites/tranche-valuation --project tranche-valuation-hr --prod` |
| Corn hedge | `vercel deploy ../valuation-sites/corn-hedge --project corn-hedge-hr --prod` |
| Debt protection | `vercel deploy ../valuation-sites/debt-protection --project debt-protection-hr --prod` |

For each subsequent deployment, prepare a new copy of the site files.

## Source material

- [Loan workbook](projects/01-two-loan-comparison/MINI-PROJECT%20THE%20TWO-LOAN%20COMPARISON_hr2917%20v1.0.xlsx) and [Treasury workbook](projects/02-zcb-yield-curve/MiniProject2%20ZCB%20Hr2917.xlsx)
- [Simulation paper](projects/03-cdo-simulation/paper/cdo_paper.pdf), [valuation note](projects/04-cdo-lintner-valuation/paper/valuation.pdf) and [valuation workbook](projects/04-cdo-lintner-valuation/CDO_Part2_Lintner_Valuation.xlsx)
- [Corn hedge figures](projects/05-farmer-brown-hedge/figures/)
- [Deal sheet](projects/06-merton-buffett-structured-transaction/Mini%20Project%206%20-%20Deal%20Sheet.pdf) and [Merton workbook](projects/06-merton-buffett-structured-transaction/Mini%20Project%206%20-%20Excel%20Model.xlsx)

The original workbooks contain the formulas and the results from the last calculation.
