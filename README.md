# EnergyLens F&B AI React

React/Vite version of the EnergyLens F&B AI prototype.

## Stack

- React
- React Router
- Vite

## Run locally

```bash
npm install
npm run dev
```

## Notes

- Assets are served from `public/`.
- Shared mock data lives in `src/data/mockData.js`.
- Analysis helpers live in `src/utils/logic.js`.
- Main app shell and page components live in `src/App.jsx`.
- Routing is handled as a React SPA with the same four prototype pages:
  - Dashboard
  - Staff Insights
  - Food Waste
  - Upload / Reports
