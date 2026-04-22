# EnergyLens

EnergyLens is a frontend prototype for a restaurant sustainability assistant. Live Website: https://main.d2enmz1eldsdni.amplifyapp.com
It helps restaurant managers spot energy waste, understand staff behavior, predict food waste, and simulate the impact of recommended actions.

This project is built as a React + Vite demo app for hackathon presentation use.  
It uses mock data only, so there is no real backend, live sensor feed, or production AI model connected.

## What This Project Is For

This prototype is meant to show one clear product story:

- detect after-hours energy waste
- identify wasteful staff behavior patterns
- forecast food over-preparation risk
- recommend practical actions to reduce cost and carbon

It is designed for demos, pitch presentations, internal product previews, and UI validation.

## Main Features

- Dashboard overview with savings, carbon, and energy metrics
- AI summary and high-priority issue callout
- Restaurant appliance layout with clickable device status
- Staff behavior insights by team and shift
- Food waste prediction and prep recommendation
- Sustainability Tycoon prediction lab with what-if controls and 12-month simulation
- ESG Passport Hub with badges, score cards, and bank-ready report flow
- Light mode and dark mode
- Persistent UI state using local storage

## Pages

### 1. Main Dashboard

Shows the overall restaurant sustainability status:

- savings
- carbon footprint
- energy usage
- AI summary
- top issue
- restaurant appliance layout
- priority actions
- team performance

### 2. Staff Insights

Shows how team behavior affects waste:

- team scores
- repeated incidents
- after-hours activity
- AI nudges

### 3. Food Waste

Shows menu demand forecasting:

- item selector
- 7-day / 30-day trend
- predicted demand
- suggested prep quantity
- waste risk

### 4. Prediction Lab

Lets the user test sustainability decisions in a digital twin style view:

- operation toggles
- strategy sliders
- investment buttons
- live gauges
- 12-month projection chart

### 5. ESG Passport Hub

Simulates manager workflow:

- upload utility bill
- upload sales CSV
- upload waste log
- view ESG passport score and rating
- unlock badge-style proof points
- view uploaded files
- export a bank-ready ESG summary

## Tech Stack

- React
- React Router
- Vite
- Plain CSS

## Project Structure

```text
public/
  Logo.jpg
  Restaurant_Logo.jpg

src/
  App.jsx
  main.jsx
  data/
    mockData.js
  utils/
    logic.js
  styles/
    main.css
```

### Important Files

- Assets are served from `public/`
- Shared mock data lives in `src/data/mockData.js`
- Analysis helpers live in `src/utils/logic.js`
- Main app shell and page components live in `src/App.jsx`
- Main styling lives in `src/styles/main.css`

## How To Run

### Requirements

- Node.js
- npm

### Install

```bash
npm install
```

### Start the app

```bash
npm run dev
```

Then open the local Vite URL shown in the terminal, usually:

```text
http://localhost:5173/
```

If you want a specific port:

```bash
npm run dev -- --port 4173
```

### Build for production

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

## How To Use The Demo

### Dashboard

1. Open the app
2. Review the main metrics
3. Click appliances in the restaurant layout
4. Read the AI reasoning and device details
5. Use `Simulate Impact` to preview savings and score improvement

### Staff Insights

1. Switch between `All shifts`, `AM`, `PM`, and `Closing`
2. Review team score comparisons
3. Check repeated incidents and AI nudges

### Food Waste

1. Select a menu item
2. Switch between `Last 7 days` and `Last 30 days`
3. Review forecast summary and prep recommendation

### Prediction Lab

1. Adjust the what-if controls on the left
2. Watch the live gauges react instantly
3. Click `RUN 12-MONTH SIMULATION`
4. Review the projected ESG, profit, and carbon trajectory

### ESG Passport Hub

1. Click an upload card
2. Choose any file locally
3. See it appear in the uploaded files list
4. Review the ESG passport score, badges, and live proof cards
5. Click export to generate a text report

## Demo Notes

- The app uses mock restaurant data for `Minato Yakitori`
- Uploads are simulated in the browser only
- Export creates a text file locally
- Theme choice and UI selections are stored in local storage
- This is a presentation prototype, not a production system

## Known Limitations

- No real authentication
- No real PDF parsing or CSV analysis
- No database
- No live IoT or appliance integrations
- No real AI API connection

## Suggested Demo Story

1. Show the dashboard and highlight the top waste issue
2. Click a high-priority appliance in the restaurant layout
3. Explain the AI reasoning and estimated impact
4. Move to Staff Insights to show which team drives the issue
5. Move to Food Waste to show prep prediction
6. Move to Prediction Lab to show the digital twin and 12-month projection
7. Move to ESG Passport Hub to show proof, financing readiness, and manager workflow
8. Use `Simulate Impact` or the prediction page to close with savings, carbon reduction, and ESG score improvement

## Git Notes

`node_modules/` is intentionally ignored and should not be committed.  
After cloning this project, run:

```bash
npm install
```

to restore dependencies locally.
