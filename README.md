# FinFlow — Personal Finance Tracker

**FinFlow** is a secure, scalable personal finance tracker built with **Next.js 16 (App Router)**, **TypeScript**, **MongoDB Atlas (Mongoose)**, and a custom financial SaaS CSS design system.

---

## ✨ Features

### 1. Landing Page & Authentication
- **Modern SaaS Landing Page**: Interactive visual showcase, feature highlights, onboarding flow, and security breakdown.
- **Secure Authentication**: Password hashing with `bcryptjs`, HttpOnly encrypted cookie sessions via `iron-session`, and IP-based rate limiting.
- **Live Password Strength Meter**: Dynamic feedback and requirement checklist during registration.
- **User Profile Management**: Manage display name, preferred currency, timezone, and update password with real-time verification.

### 2. Financial Accounts & Balances
- **Multi-Account Support**: Manage Cash, Bank accounts, UPI/Wallets, Credit Cards, and Other accounts in one unified hub.
- **Real-Time Balances**: Accurate integer minor-unit arithmetic prevents floating-point inaccuracies.
- **Account Actions**: Create, edit, search, filter by account type, and safely deactivate accounts without losing transaction history.

### 3. Transaction Management
- **Transaction Types**: Record Income (`↑`), Expenses (`↓`), and Account-to-Account Transfers (`↔`).
- **Atomic Operations**: MongoDB session transactions guarantee that balances and transaction logs update or roll back atomically.
- **Filtering & Search**: Filter by type, account, date range, and keyword search with server-side pagination.

### 4. Interactive Dashboard
- **Key Metrics Overview**: Real-time Total Balance, Income, Expenses, and Net Savings / Savings Rate with period comparison deltas.
- **Cash Flow Trends**: Interactive Recharts AreaChart with custom tooltips and smooth gradients.
- **Spending by Category**: Donut chart with category breakdown and color-coded legend.
- **Quick Actions**: Add transactions directly from the dashboard modal without leaving the page.

### 5. EDA & Behavioral Analytics Engine (Module 4)
- **Statistical Core**: Pure arithmetic and statistical calculations for mean, median, quartiles (Q1, Q2, Q3, IQR), percentiles (P25..P99), standard deviation, and rolling moving averages.
- **Preprocessing Pipeline**: Temporal feature engineering, non-destructive duplicate detection heuristic, and transparent data quality metrics.
- **Time Patterns & Behavioral Insights**: Weekday vs Weekend normalized spending comparison, Day-of-Week distribution, potential recurring pattern detector, and high-frequency category analysis.
- **Statistical Distribution**: Quartile breakdown, dispersion metrics, and frequency histogram brackets.
- **Account & Instrument Analytics**: Net cash flow by financial account and payment instrument breakdown.

### 6. Financial Insights & Anomaly Detection Engine (Module 5)
- **Deterministic & Explainable Intelligence**: Transparent statistical detection using IQR rules, Z-Scores, category medians, moving averages, and period deltas (no opaque black-box AI).
- **Multi-Signal Anomaly Detection**: Evaluates IQR boundaries (`Q3 + 1.5×IQR`), Z-Scores (`|z| >= 2.5σ`), category multipliers, and daily spending spikes to generate explainable confidence (`LOW`, `MEDIUM`, `HIGH`).
- **Trend & Behavioral Observations**: Category-level spending increases/decreases, fastest-growing categories, largest absolute outlays, savings rate shifts, and normalized weekend disparities.
- **Explainability Drawer & Evidence Matrix**: Inspect why any insight or anomaly was flagged, with supporting statistical evidence, historical baselines, and linked source transactions.
- **Hybrid Lifecycle Management**: Dynamically computed intelligence combined with persisted user actions (`VIEWED`, `DISMISSED`, `RESOLVED`) using deterministic fingerprinting.
- **Dashboard Intelligence Widget**: Top prioritized financial signals embedded directly on the main dashboard with quick navigation.

### 7. Advanced Category Management & Rules (Module 6)
- **Hierarchical Categories**: Multi-level parent-child categorization tree with automatic seeding of standard defaults for new users.
- **Essential vs. Discretionary Classification**: Tag categories as Needs (`ESSENTIAL`), Wants (`DISCRETIONARY`), or Neutral (`OTHER`) with real-time analytical ratio tracking.
- **Priority-Based Rule Engine**: Automatic transaction categorization engine evaluating description, notes, and payment methods against `CONTAINS`, `EQUALS`, `STARTS_WITH`, `ENDS_WITH`, or `REGEX` conditions.
- **Non-Destructive Deletion**: Automatic transaction audit preventing data loss by archiving active category associations.

### 8. Budget Management & Budget Analytics (Module 7)
- **Category-Linked Monthly Budgets**: Set spending limits per category in integer minor units with uniqueness constraints.
- **Daily Spending Velocity & Projections**: Real-time spending velocity calculation (`actual / daysElapsed`) and projected month-end outlay (`velocity × daysInMonth`).
- **Intelligent Health Classification**: Contextual categorization into `SAFE`, `WARNING` (pacing faster than monthly timeframe), `CRITICAL` (>=85% spent with days remaining), and `OVER_BUDGET`.
- **Budget vs. Actual Visuals**: Responsive Recharts bar chart comparisons and actionable insight recommendations.

### 9. Recurring Transactions & Cash-Flow Planning (Module 8)
- **Commitments & Inflows**: Track recurring subscriptions, rent, loan EMIs, and salaries across Weekly, Monthly, Quarterly, and Yearly frequencies.
- **Recurrence Pattern Detection**: Statistical detection engine identifying repeated merchant transactions, evaluating amount variance and date intervals to propose confidence-scored suggestions.
- **Upcoming Cash-Flow Timeline**: Chronological event projection across 30, 60, and 90-day forward horizons.
- **Burden Ratio Analytics**: Computes expected income, expected expenses, net cash flow margin, and recurring expense burden ratios.

### 10. Advanced Time-Series & Trend Analytics (Module 9)
- **Continuous Zero-Filled Series**: Continuous chronological time-series generation for Daily, Weekly, and Monthly resolutions with explicit zero-filling for missing gaps.
- **Sliding Rolling Averages**: 7-day, 14-day, and 30-day moving averages with deterministic trajectory direction (`UPWARD`, `STABLE`, `DOWNWARD`).
- **Growth & Category Trajectories**: Safe Month-over-Month and Period-over-Period growth rates with category classifications (`STRONGLY_INCREASING`, `INCREASING`, `STABLE`, `DECREASING`, `STRONGLY_DECREASING`).
- **Spending Volatility & Predictability**: Standard deviation and Coefficient of Variation ($CV = \sigma / \mu$) ranking predictable vs unpredictable expense outlays.
- **Cyclical Seasonality**: Month-by-month cyclical deviation evaluation with strict data sufficiency guardrails (minimum 6–12 months threshold).
- **Spending Momentum Indicator**: 30-day spending acceleration/deceleration vs prior 30-day period.
- **Prioritized Trend Insights**: High-impact time-series intelligence cards with confidence scores and actionable recommendations.

### 11. Financial Goals & Goal Analytics (Module 10)
- **Goal Milestones & Tracking**: Set goals (Emergency Fund, Purchases, Travel, Debt Payoff) in integer minor units with contribution history logging.
- **Realistic Savings Capacity**: Conservative monthly savings capacity estimation ($\text{Income} - \text{Essential Outflows} - \text{Recurring Commitments}$).
- **Timeline Projections & Feasibility**: Projects completion dates and evaluates deadline feasibility (`AHEAD_OF_SCHEDULE`, `ON_TRACK`, `AT_RISK`, `BEHIND_SCHEDULE`, `OVERDUE`).
- **Achievement Likelihood (0–100%)**: Multi-factor explainable probability score evaluating capacity coverage, contribution consistency, deadline buffer, and budget health.
- **Spending Behavior Impact**: Identifies monthly savings gaps and recommends specific discretionary spending category trims (Dining, Shopping, Entertainment).
- **Interactive What-If Scenario Simulator**: Non-destructive simulator testing the impact of extra monthly contributions, lump-sum deposits, and deadline adjustments.
- **Portfolio Capacity Analysis**: Multi-goal demand vs capacity comparison with priority conflict warnings.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Turbopack, Server Components)
- **Language**: TypeScript (Strict Mode)
- **Database & ODM**: MongoDB Atlas with [Mongoose 9](https://mongoosejs.com/)
- **Validation**: [Zod 4](https://zod.dev/)
- **Session Auth**: [iron-session 8](https://github.com/vvo/iron-session) (Encrypted HttpOnly cookies)
- **Charts**: [Recharts 3](https://recharts.org/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Date Handling**: [date-fns](https://date-fns.org/)
- **Styling**: Vanilla CSS Design Tokens with Inter Typography

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18.18+ or 20+
- MongoDB database (MongoDB Atlas connection string or local MongoDB instance)

### 1. Clone the repository
```bash
git clone https://github.com/JKsdomain/Personal-finance-tracker-FinFlow.git
cd Personal-finance-tracker-FinFlow
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env.local` file in the project root:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/personal-finance-tracker?retryWrites=true&w=majority
SESSION_SECRET=your-secure-32-characters-or-longer-session-secret
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser.

### 5. Build for production
```bash
npm run build
npm run start
```

---

## 🔒 Security Principles

1. **Server-Side Data Scoping**: All database queries enforce `{ userId }` filter verification derived from the encrypted session cookie.
2. **Minor Unit Arithmetic**: Monetary amounts are converted to integer minor units (paise/cents) before persistence to eliminate precision loss.
3. **Password Security**: Passwords are salted and hashed using `bcryptjs` and never exposed in API responses or user models.
4. **Rate Limiting**: LRU cache protects sensitive authentication routes against brute-force attempts.

---

## 📄 License

This project is licensed under the MIT License.
