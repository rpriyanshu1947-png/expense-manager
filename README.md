# Ledger — Expense Manager

A responsive, dependency-free expense management project built with HTML, CSS and vanilla JavaScript.

## Getting started

1. Extract the ZIP file.
2. Open the `expense-manager` folder in your code editor (for example, Visual Studio Code).
3. Open `index.html` in a modern browser. For the most consistent local storage behavior, run a local static server from this folder:

   ```sh
   python -m http.server 8000
   ```

   Then visit http://localhost:8000. You can also use the VS Code Live Server extension.

No installation, API keys, database or build tools are required.

## Features

- Overview cards for selected monthly income, expenses, net savings and transaction count.
- Add, edit and delete income or expense transactions.
- Search and filter transactions by description, category and type.
- Visualize six months of cash flow and the selected month's category breakdown.
- Set a spending budget for any month.
- Download the selected month's transactions as CSV.
- Browser localStorage persistence.
- Responsive desktop and mobile layouts.

The initial transactions and budget are fictional examples. Click **Remove sample data** to clear them without deleting your own entries. Amounts are displayed in Indian rupees (INR), and stored as integer paise.

## Files

- `index.html` — page structure, forms and dialogs.
- `style.css` — layout, visual styling, chart styling and responsive breakpoints.
- `script.js` — sample data, transaction CRUD, budgeting, filters, chart rendering, CSV export and persistence.

## Limitations

This is a frontend-only project. There is no login, bank connection, server-side database or cross-device sync. Browser data can be lost when storage is cleared or if private browsing ends. Export CSV regularly if you need a separate record. The CSV export does not include budgets or import functionality.
