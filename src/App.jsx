import { useEffect, useState } from "react";
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { data } from "./data/mockData.js";
import * as logic from "./utils/logic.js";

const storageKey = "energylens-react-state";
const icons = {
  moon: "\u263E",
  sun: "\u263C",
  money: "\u{1F4B0}",
  leaf: "\u{1F331}",
  zap: "\u26A1",
  chef: "\u{1F468}\u200D\u{1F373}",
  alert: "\u{1F6A8}",
  play: "\u25B6",
  trophy: "\u{1F3C6}",
  heart: "\u2764",
  globe: "\u{1F310}",
  medal: "\u{1F948}",
  rocket: "\u{1F680}",
  document: "\u{1F4C4}",
  silver: "\u{1F948}",
  gold: "\u{1F3C6}"
};

function defaultTwinSettings() {
  return {
    shiftPrepTime: false,
    automateOffHourPower: true,
    biodegradablePackaging: false,
    supplierLocalism: 60,
    acSetPoint: 22,
    solarArray: false,
    upgradeChiller: false
  };
}

const kitchenLayoutPresets = {
  "minato-yakitori": {
    zones: [
      { label: "Hot Prep", x: 8, y: 12, w: 34, h: 34 },
      { label: "Retail Display", x: 66, y: 10, w: 26, h: 34 },
      { label: "Back-of-house", x: 42, y: 16, w: 22, h: 24 },
      { label: "Cold Wall", x: 62, y: 58, w: 30, h: 24 },
      { label: "Wash / Pack", x: 10, y: 62, w: 26, h: 20 }
    ],
    appliances: [
      {
        id: "back-ac",
        device: "Back-of-house AC",
        label: "Back AC",
        shortLabel: "AC",
        zone: "Back-of-house",
        x: 45,
        y: 18,
        w: 17,
        h: 11,
        liveLoadKw: 6.9,
        baselineLoadKw: 2.4,
        owner: "Closing Team",
        lastChecked: "10:20 PM",
        usageNote: "Cooling remained active after the stocktake ended.",
        aiReasoning: [
          "Air-conditioning draw stayed high even after inventory activity ended.",
          "The closing sequence likely started late and skipped HVAC shutdown.",
          "Historical night-close data shows this as the strongest avoidable load source."
        ]
      },
      {
        id: "kitchen-lights",
        device: "Kitchen lights",
        label: "Kitchen Lights",
        shortLabel: "Lights",
        zone: "Hot Prep",
        x: 16.6,
        y: 15,
        w: 16,
        h: 11,
        liveLoadKw: 3.2,
        baselineLoadKw: 0.9,
        owner: "Closing Team",
        lastChecked: "10:31 PM",
        usageNote: "Cleaning station lights stayed on after restock.",
        aiReasoning: [
          "Lighting circuits stayed above expected end-of-shift draw for 24 minutes.",
          "Restock activity probably finished without a final switch-off confirmation."
        ]
      },
      {
        id: "beverage-chiller",
        device: "Beverage chiller strip",
        label: "Beverage Chiller",
        shortLabel: "Chiller",
        zone: "Retail Display",
        x: 73,
        y: 18,
        w: 17,
        h: 12,
        liveLoadKw: 2.5,
        baselineLoadKw: 1.6,
        owner: "Service AM",
        lastChecked: "10:40 PM",
        usageNote: "Door openings caused a moderate recovery spike.",
        aiReasoning: [
          "Cooling recovery is elevated but still below critical threshold.",
          "Repeated late promo-display access is driving moderate after-hours load."
        ]
      },
      {
        id: "rice-warmer",
        device: "Rice warmer",
        label: "Rice Warmer",
        shortLabel: "Warm",
        zone: "Hot Prep",
        x: 19,
        y: 29,
        w: 14,
        h: 11,
        liveLoadKw: 1.1,
        baselineLoadKw: 1,
        owner: "Kitchen PM",
        lastChecked: "10:14 PM",
        usageNote: "Cool-down load is within acceptable range.",
        aiReasoning: [
          "The warm hold unit is tapering down normally after service.",
          "No abnormal standby behavior was flagged tonight."
        ]
      },
      {
        id: "display-light-bank",
        device: "Display light bank",
        label: "Display Lights",
        shortLabel: "Display",
        zone: "Retail Display",
        x: 76,
        y: 30,
        w: 16,
        h: 11,
        liveLoadKw: 0.8,
        baselineLoadKw: 0.8,
        owner: "Service AM",
        lastChecked: "9:55 PM",
        usageNote: "Lighting profile is aligned with the standard close routine.",
        aiReasoning: [
          "Lighting load shut down on schedule with no unusual rebound."
        ]
      }
    ]
  }
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function defaultUploadsState() {
  const uploads = {};
  data.restaurants.forEach((restaurant) => {
    uploads[restaurant.id] = clone(data.defaultUploads[restaurant.id] || []);
  });
  return uploads;
}

function loadState() {
  const fallback = {
    restaurantId: data.restaurants[0].id,
    month: data.months[0],
    shift: "All shifts",
    item: data.menuItems[0],
    range: 30,
    theme: "light",
    loggedIn: true,
    twinSettings: defaultTwinSettings(),
    twinSimulationRan: false,
    selectedApplianceId: null,
    showSimulation: false,
    uploads: defaultUploadsState()
  };

  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "{}");
    const hasStoredRestaurant = data.restaurants.some((restaurant) => restaurant.id === stored.restaurantId);
    return {
      restaurantId: hasStoredRestaurant ? stored.restaurantId : fallback.restaurantId,
      month: data.months.includes(stored.month) ? stored.month : fallback.month,
      shift: stored.shift || fallback.shift,
      item: data.menuItems.includes(stored.item) ? stored.item : fallback.item,
      range: stored.range === 7 ? 7 : 30,
      theme: stored.theme === "dark" ? "dark" : "light",
      loggedIn: stored.loggedIn !== false,
      twinSettings: {
        ...defaultTwinSettings(),
        ...(stored.twinSettings || {})
      },
      twinSimulationRan: stored.twinSimulationRan === true,
      selectedApplianceId: stored.selectedApplianceId || null,
      showSimulation: stored.showSimulation === true,
      uploads: Object.assign(fallback.uploads, stored.uploads || {})
    };
  } catch (error) {
    return fallback;
  }
}

function pageMeta(page) {
  const map = {
    dashboard: {
      title: "Restaurant Sustainability Dashboard",
      description: "Monitor energy, carbon, food waste, and the actions that matter most for the month."
    },
    staff: {
      title: "Staff Behavior Insights",
      description: "See repeated waste patterns and where targeted nudges can help."
    },
    food: {
      title: "Food Waste Prediction",
      description: "Forecast demand and tighten prep before waste happens."
    },
    uploads: {
      title: "ESG Passport Hub",
      description: "Turn sustainability performance into a bank-ready ESG story with badges, proof, and report exports."
    },
    prediction: {
      title: "Sustainability Tycoon",
      description: "Test what-if operating changes and preview a 12-month digital twin simulation."
    }
  };

  return map[page] || map.dashboard;
}

function routeToPage(pathname) {
  if (pathname === "/staff-insights") {
    return "staff";
  }
  if (pathname === "/food-waste") {
    return "food";
  }
  if (pathname === "/upload-reports") {
    return "uploads";
  }
  if (pathname === "/esg-passport-hub") {
    return "uploads";
  }
  if (pathname === "/prediction-lab") {
    return "prediction";
  }
  return "dashboard";
}

function themeToggleLabel(theme) {
  return theme === "dark" ? `${icons.sun} Light mode` : `${icons.moon} Dark mode`;
}

function metricGlyph(tone) {
  const glyphs = {
    energy: "kWh",
    carbon: "CO2",
    waste: "Waste",
    savings: "RM",
    score: "AI",
    mini: "AI"
  };
  return glyphs[tone] || "AI";
}

function CarbonValue({ tons }) {
  return (
    <>
      {tons.toFixed(2)} tCO<sub>2</sub>
    </>
  );
}

function treeEquivalent(carbonKg) {
  return Math.max(1, Math.round(carbonKg / 22));
}

function formatCarbonImpact(carbonKg) {
  return (
    <>
      {icons.leaf} {carbonKg} kg CO<sub>2</sub> (approx planting {treeEquivalent(carbonKg)} {treeEquivalent(carbonKg) === 1 ? "tree" : "trees"})
    </>
  );
}

function compactCause(cause) {
  if (!cause) {
    return "Manual shutdown missed";
  }
  if (cause.toLowerCase().includes("manual shutdown")) {
    return "Manual shutdown missed";
  }
  return cause.replace("during closing walkthrough", "").replace(/\s+/g, " ").trim();
}

function compactFix(recommendation) {
  if (!recommendation) {
    return "Schedule auto shutoff";
  }
  if (recommendation.toLowerCase().includes("shutoff") || recommendation.toLowerCase().includes("shut off")) {
    return "Schedule auto shutoff";
  }
  return recommendation;
}

function dashboardScenario(profile) {
  const biggestTeamIssue = [...profile.teamIncidents].sort((left, right) => right.count - left.count)[0];
  const totalAfterHoursKwh = profile.afterHoursActivity.reduce((sum, row) => sum + row.kwh, 0) || 1;
  const teamAfterHoursKwh = biggestTeamIssue
    ? profile.afterHoursActivity
        .filter((row) => row.team === biggestTeamIssue.team)
        .reduce((sum, row) => sum + row.kwh, 0)
    : 0;
  const behaviorShare = Math.max(10, Math.floor(((teamAfterHoursKwh / totalAfterHoursKwh) * 100) / 5) * 5);
  const topAlert = profile.alerts[0] || null;

  return {
    topAlert,
    currentGreenScore: Math.max(72, profile.greenScore),
    projectedGreenScore: Math.min(96, Math.max(72, profile.greenScore) + 8),
    simulatedSavings: Math.round(profile.potentialSavings * 0.91),
    simulatedCarbonKg: Math.max(18, Math.round(profile.carbonEstimate * 1000 * 0.0705)),
    aiInsightCopy: "This month, most energy waste comes from after-hours AC usage and closing shift behavior. Food waste is driven by over-preparation of pastry items.",
    behaviorTitle: `${icons.chef} Behavior Insight (AI Detected)`,
    behaviorText: `${biggestTeamIssue ? biggestTeamIssue.team : "Kitchen PM"} shift is responsible for ${behaviorShare}% of after-hours energy waste`,
    explainabilityText: "Based on repeated after-hours usage in 4 of the last 7 days",
    foodWasteDriver: "Pastry over-preparation is the main waste driver",
    topIssueProblem: topAlert && topAlert.device.toLowerCase().includes("ac")
      ? "AC running after closing"
      : topAlert
        ? `${topAlert.device} running after closing`
        : "After-hours waste detected",
    topIssueCause: compactCause(topAlert ? topAlert.cause : ""),
    topIssueFix: compactFix(topAlert ? topAlert.recommendation : ""),
    topIssueImpact: topAlert ? `${logic.formatCurrency(topAlert.monthlyLossRM)} + ${topAlert.carbonKg} kg CO2` : `${logic.formatCurrency(0)} + 0 kg CO2`
  };
}

function leaderboardTrend(team) {
  if (team.score >= 84) {
    return { label: "+4 pts", direction: "up" };
  }
  if (team.score >= 72) {
    return { label: "+1 pt", direction: "steady" };
  }
  return { label: "-3 pts", direction: "down" };
}

function layoutAppliancesInZones(appliances, zones) {
  const layoutById = {};

  zones.forEach((zone) => {
    const zoneAppliances = appliances
      .filter((appliance) => appliance.zone === zone.label)
      .slice()
      .sort((left, right) => (left.y !== right.y ? left.y - right.y : left.x - right.x));

    if (!zoneAppliances.length) {
      return;
    }

    const paddingX = 2.4;
    const paddingBottom = 2.4;
    const labelBand = 6.4;
    const contentX = zone.x + paddingX;
    const contentY = zone.y + labelBand;
    const contentW = Math.max(6, zone.w - (paddingX * 2));
    const contentH = Math.max(6, zone.h - labelBand - paddingBottom);

    if (zoneAppliances.length === 1) {
      const single = zoneAppliances[0];
      layoutById[single.id] = {
        x: contentX + ((contentW - single.w) / 2),
        y: contentY + ((contentH - single.h) / 2)
      };
      return;
    }

    const rows = zoneAppliances.length === 2 ? 2 : Math.ceil(zoneAppliances.length / 2);
    const gapY = rows === 1 ? 0 : Math.min(3, Math.max(1.6, contentH * 0.08));
    const totalHeight = zoneAppliances.reduce((sum, appliance) => sum + appliance.h, 0) + ((zoneAppliances.length - 1) * gapY);
    let currentY = contentY + Math.max(0.5, (contentH - totalHeight) / 2);

    zoneAppliances.forEach((appliance) => {
      layoutById[appliance.id] = {
        x: contentX + ((contentW - appliance.w) / 2),
        y: currentY
      };
      currentY += appliance.h + gapY;
    });
  });

  return appliances.map((appliance) => {
    const positioned = layoutById[appliance.id];
    return positioned ? { ...appliance, ...positioned } : appliance;
  });
}

function getKitchenLayoutData(profile) {
  const preset = kitchenLayoutPresets[profile.id] || kitchenLayoutPresets[data.restaurants[0].id];
  const appliances = layoutAppliancesInZones(
    preset.appliances.map((appliance) => {
      const alert = profile.alerts.find((item) => item.device === appliance.device);
      const isHigh = alert && (alert.severity === "critical" || alert.severity === "high");
      const priority = isHigh ? "high" : alert ? "medium" : "normal";

      return {
        id: appliance.id,
        label: appliance.label,
        shortLabel: appliance.shortLabel,
        zone: appliance.zone,
        x: appliance.x,
        y: appliance.y,
        w: appliance.w,
        h: appliance.h,
        priority,
        currentLoadKw: alert ? Math.max(appliance.liveLoadKw, Math.round((appliance.liveLoadKw + 0.4) * 10) / 10) : appliance.liveLoadKw,
        baselineLoadKw: appliance.baselineLoadKw,
        owner: alert ? (alert.lastSeenTeam || appliance.owner) : appliance.owner,
        lastChecked: alert ? alert.detectedAt : appliance.lastChecked,
        usageNote: alert ? alert.cause : appliance.usageNote,
        monthlyLossRM: alert ? alert.monthlyLossRM : 0,
        carbonKg: alert ? alert.carbonKg : 0,
        excessKwh: alert ? alert.kwhLoss : 0,
        afterHoursMinutes: alert ? (alert.afterHoursMinutes || Math.max(8, Math.round(alert.kwhLoss * 0.75))) : 0,
        recommendation: alert ? alert.recommendation : "No action needed",
        summary: alert ? alert.message : `${appliance.label} is within the expected operating range.`,
        weeklyIncidents: alert ? (alert.weeklyIncidents || (priority === "high" ? 4 : 2)) : 0,
        aiReasoning: alert
          ? [
              "AI flagged this device because live draw stayed above baseline after closing.",
              appliance.aiReasoning[0],
              `Recommended next step: ${alert.recommendation}.`
            ].concat(appliance.aiReasoning.slice(1))
          : appliance.aiReasoning
      };
    }),
    preset.zones
  );

  return {
    zones: preset.zones,
    appliances
  };
}

function getSelectedAppliance(layoutData, selectedApplianceId) {
  return (
    layoutData.appliances.find((appliance) => appliance.id === selectedApplianceId) ||
    layoutData.appliances.find((appliance) => appliance.priority === "high") ||
    layoutData.appliances[0]
  );
}

function pageTitle(page, profile) {
  if (page === "dashboard") {
    return "EnergyLens | Dashboard";
  }
  if (page === "staff") {
    return "EnergyLens | Staff Insights";
  }
  if (page === "food") {
    return "EnergyLens | Food Waste Prediction";
  }
  if (page === "uploads") {
    return "EnergyLens | ESG Passport Hub";
  }
  if (page === "prediction") {
    return "EnergyLens | Sustainability Tycoon";
  }
  return `EnergyLens | ${profile.name}`;
}

function clampMetric(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getEsgTier(score) {
  if (score >= 85) {
    return { label: "GOLD", icon: icons.gold, tone: "gold" };
  }
  if (score >= 70) {
    return { label: "SILVER", icon: icons.silver, tone: "silver" };
  }
  return { label: "BRONZE", icon: icons.medal, tone: "bronze" };
}

function buildDigitalTwin(profile, settings) {
  const baseScore = Math.max(72, profile.greenScore);
  let esgScore = baseScore;
  let profitMargin = 4.8;
  let carbonDelta = -9.4;
  let loyalty = 8;
  let monthlySavings = profile.potentialSavings;

  if (settings.shiftPrepTime) {
    esgScore += 4;
    profitMargin += 1.8;
    carbonDelta -= 4.8;
    loyalty += 1.5;
    monthlySavings += 78;
  }

  if (settings.automateOffHourPower) {
    esgScore += 6;
    profitMargin += 2.4;
    carbonDelta -= 10.6;
    loyalty += 2.4;
    monthlySavings += 96;
  }

  if (settings.biodegradablePackaging) {
    esgScore += 5;
    profitMargin -= 0.9;
    carbonDelta -= 6.4;
    loyalty += 5.5;
  }

  const localismDelta = settings.supplierLocalism - 60;
  esgScore += localismDelta * 0.12;
  profitMargin -= Math.max(0, localismDelta) * 0.025;
  carbonDelta -= localismDelta * 0.23;
  loyalty += localismDelta * 0.07;

  const acDelta = settings.acSetPoint - 22;
  esgScore += acDelta * 0.8;
  profitMargin += acDelta * 0.6;
  carbonDelta -= acDelta * 2.2;
  loyalty += acDelta <= 2 ? acDelta * 0.5 : 1 - ((acDelta - 2) * 0.4);
  monthlySavings += Math.max(0, acDelta) * 30;

  if (settings.solarArray) {
    esgScore += 8;
    profitMargin += 3.8;
    carbonDelta -= 14.5;
    loyalty += 3.2;
    monthlySavings += 145;
  }

  if (settings.upgradeChiller) {
    esgScore += 5;
    profitMargin += 1.6;
    carbonDelta -= 7.2;
    loyalty += 1.8;
    monthlySavings += 64;
  }

  const liveEsgScore = clampMetric(Math.round(esgScore), 58, 96);
  const liveTier = getEsgTier(liveEsgScore);
  const nextMilestoneDelta = Math.max(0, 85 - liveEsgScore);
  const profitGaugeValue = clampMetric(Number(profitMargin.toFixed(1)), -15, 20);
  const planetGaugeValue = clampMetric(Number(carbonDelta.toFixed(1)), -50, 30);
  const loyaltyGaugeValue = clampMetric(Math.round(loyalty), 0, 100);
  const currentSavings = Math.round(monthlySavings);

  const profitLine = [];
  const esgLine = [];
  const carbonLine = [];

  for (let index = 0; index < 12; index += 1) {
    const progress = index / 11;
    const seasonalWave = [0, 0.8, 0.4, 1.1, 0.2, 1.4, 0.7, 1.8, 1.2, 2.4, 1.6, 2.9][index];
    const carbonWave = [0, -0.6, -0.8, -1.2, -1.6, -2.1, -2.8, -3.2, -3.9, -4.6, -5.1, -5.7][index];

    profitLine.push(Number((58 + (profitGaugeValue * 1.1 * progress) + seasonalWave).toFixed(1)));
    esgLine.push(Math.round(baseScore + ((liveEsgScore - baseScore + 7) * progress)));
    carbonLine.push(Number((72 + (planetGaugeValue * 0.75 * progress) + carbonWave).toFixed(1)));
  }

  const milestoneMonth = esgLine.findIndex((score) => score >= 85);

  return {
    baseScore,
    liveEsgScore,
    liveTier,
    nextMilestoneDelta,
    profitGaugeValue,
    planetGaugeValue,
    loyaltyGaugeValue,
    currentSavings,
      monthlyProjection: {
        labels: ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "M11", "M12"],
        profit: profitLine,
        esg: esgLine,
        carbon: carbonLine,
        milestoneMonth: milestoneMonth >= 0 ? milestoneMonth : 5
      }
  };
}

function buildPassportModel(profile, twin) {
  const passportScore = clampMetric(Math.round((profile.greenScore * 0.45) + (twin.liveEsgScore * 0.55)), 60, 96);
  const rating = getEsgTier(passportScore);

  return {
    score: passportScore,
    rating,
    scoreDelta: Math.max(4, passportScore - 64),
    pointsToGold: Math.max(0, 85 - passportScore),
    bankReady: passportScore >= 85,
    liveCards: [
      { label: "Live ESG score", value: `${passportScore}/100`, note: "Continuously refreshed from current operating signals." },
      { label: "Passport status", value: rating.label, note: "Verified by CarbonTwin AI with this month's operating model." },
      { label: "Loan readiness", value: passportScore >= 85 ? "Eligible" : "In progress", note: passportScore >= 85 ? "Ready for green financing discussion." : `${Math.max(1, 85 - passportScore)} more points to unlock better financing.` }
    ],
    badges: [
      {
        title: "Zero-Waste Hero",
        active: true,
        note: "Glowing / Active"
      },
      {
        title: "Energy Efficient '26",
        active: twin.profitGaugeValue > 7,
        note: twin.profitGaugeValue > 7 ? "Glowing / Active" : "Nearly unlocked"
      },
      {
        title: "Supply Chain Leader",
        active: twin.liveEsgScore >= 84,
        note: twin.liveEsgScore >= 84 ? "Glowing / Active" : "Lock this by switching to 80% local suppliers"
      }
    ]
  };
}

function buildWasteBars(forecast) {
  return forecast.series.map((value, index) => ({
    label: `${index + 1}`,
    value: Number(Math.max(0.2, ((forecast.defaultPrep - value) * forecast.wasteKgPerUnit)).toFixed(1))
  }));
}

function buildSummaryTrend(summary, passportScore) {
  return [
    { label: "Alerts", value: summary.alertsDetected * 12 },
    { label: "Actions", value: summary.highPriorityRecommendations * 18 },
    { label: "ESG", value: passportScore },
    { label: "CO2", value: summary.carbonReductionPct * 2 }
  ];
}

function BarChart({ bars, tone = "green", footerLeft, footerRight, valueSuffix = "" }) {
  const maxValue = Math.max(...bars.map((bar) => bar.value), 1);

  return (
    <div className="bar-chart">
      <div className={`bar-chart-grid tone-${tone}`}>
        {bars.map((bar) => {
          const height = Math.max(10, (bar.value / maxValue) * 100);
          return (
            <div key={bar.label} className="bar-chart-column">
              <span className="bar-chart-value">
                {bar.value}
                {valueSuffix}
              </span>
              <div className="bar-chart-track">
                <div className="bar-chart-fill" style={{ height: `${height}%` }}></div>
              </div>
              <span className="bar-chart-label">{bar.label}</span>
            </div>
          );
        })}
      </div>
      <div className="chart-footer">
        <span>{footerLeft}</span>
        <span>{footerRight}</span>
      </div>
    </div>
  );
}

function CircleScoreGauge({ score, rating }) {
  const degrees = (score / 100) * 360;
  return (
    <div className={`passport-score-gauge ${rating.tone}`} style={{ background: `conic-gradient(var(--passport-ring) 0deg ${degrees}deg, rgba(148, 163, 184, 0.16) ${degrees}deg 360deg)` }}>
      <div className="passport-score-inner">
        <strong>{score}/100</strong>
        <span>{rating.label} RATING {rating.icon}</span>
      </div>
    </div>
  );
}

function ProfitGauge({ value }) {
  const percent = ((value + 15) / 35) * 180;
  return (
    <div className="gauge-card">
      <p className="section-kicker">Profit Gauge</p>
      <div className="semi-gauge">
        <div className="semi-gauge-arc" style={{ background: `conic-gradient(from 180deg, #ef4444 0deg, #f59e0b 70deg, #22c55e ${percent}deg, rgba(148, 163, 184, 0.18) ${percent}deg 180deg, transparent 180deg)` }}></div>
        <div className="semi-gauge-center">
          <strong>{value > 0 ? "+" : ""}{value}%</strong>
          <span>Monthly margin</span>
        </div>
      </div>
    </div>
  );
}

function PlanetGauge({ value }) {
  const normalized = clampMetric(((30 - value) / 80) * 100, 0, 100);
  return (
    <div className="gauge-card">
      <p className="section-kicker">Planet Gauge</p>
      <div className="planet-gauge">
        <div className="planet-gauge-track">
          <div className="planet-gauge-fill" style={{ height: `${normalized}%` }}></div>
        </div>
        <div className="planet-gauge-copy">
          <strong>{value > 0 ? "+" : ""}{value}%</strong>
          <span>Carbon spike</span>
        </div>
      </div>
    </div>
  );
}

function LoyaltyGauge({ value }) {
  return (
    <div className="gauge-card">
      <p className="section-kicker">Customer Loyalty</p>
      <div className="loyalty-gauge">
        <div className="loyalty-heart" style={{ ["--heart-fill"]: `${value}%` }}>
          {icons.heart}
        </div>
        <strong>+{value}%</strong>
        <span>'Green' affinity</span>
      </div>
    </div>
  );
}

function ProjectionChart({ projection }) {
  const width = 760;
  const height = 300;
  const padding = 30;
  const allValues = [...projection.profit, ...projection.esg, ...projection.carbon];
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const range = max - min || 1;

  function buildPoints(series) {
    return series.map((value, index) => {
      const x = padding + (index * (width - (padding * 2)) / Math.max(series.length - 1, 1));
      const y = height - padding - (((value - min) / range) * (height - (padding * 2)));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
  }

  const milestoneX = padding + (projection.milestoneMonth * (width - (padding * 2)) / Math.max(projection.labels.length - 1, 1));

  return (
    <div className="projection-chart-wrap">
      <svg className="projection-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="12-month business projection">
        <line className="projection-milestone-line" x1={milestoneX} x2={milestoneX} y1={padding * 0.4} y2={height - padding} />
        <polyline className="projection-line esg" points={buildPoints(projection.esg)} />
        <polyline className="projection-line profit" points={buildPoints(projection.profit)} />
        <polyline className="projection-line carbon" points={buildPoints(projection.carbon)} />
        {projection.labels.map((label, index) => {
          const x = padding + (index * (width - (padding * 2)) / Math.max(projection.labels.length - 1, 1));
          return <text key={label} className="projection-axis-label" x={x} y={height - 6} textAnchor="middle">{label}</text>;
        })}
      </svg>
      <div className="projection-milestone-badge">
        {icons.gold} 85+ Score: Green Loan Approved
      </div>
      <div className="projection-legend">
        <span><i className="legend-dot esg"></i> ESG Score</span>
        <span><i className="legend-dot profit"></i> Operating Profit</span>
        <span><i className="legend-dot carbon dashed"></i> Carbon Footprint</span>
      </div>
    </div>
  );
}

function ToggleControl({ label, checked, hint, onChange }) {
  return (
    <button type="button" className={`control-toggle${checked ? " active" : ""}`} onClick={() => onChange(!checked)}>
      <div className="control-toggle-head">
        <strong>{label}</strong>
        <span className={`control-switch${checked ? " active" : ""}`}>
          <i></i>
        </span>
      </div>
      <p className="muted-copy">{hint}</p>
    </button>
  );
}

function SliderControl({ label, value, min, max, suffix = "", hint, onChange }) {
  return (
    <label className="slider-control">
      <div className="slider-control-head">
        <strong>{label}</strong>
        <span>{value}{suffix}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <p className="muted-copy">{hint}</p>
    </label>
  );
}

function Card({ title, subtitle = "Live view", className = "", children }) {
  return (
    <section className={`card${className ? ` ${className}` : ""}`}>
      <div className="card-head">
        <div>
          <p className="section-kicker">{subtitle}</p>
          <h3>{title}</h3>
        </div>
      </div>
      {children}
    </section>
  );
}

function MetricCard({ label, value, note, tone, extraClass = "" }) {
  return (
    <article className={`metric-card${tone ? ` ${tone}` : ""}${extraClass ? ` ${extraClass}` : ""}`}>
      <div className="metric-top">
        <p className="metric-label">{label}</p>
        <span className="metric-glyph">{metricGlyph(tone)}</span>
      </div>
      <h3 className="metric-value">{value}</h3>
      <p className="metric-note">{note}</p>
    </article>
  );
}

function SecondaryStat({ label, value, note, tone }) {
  return (
    <article className={`secondary-stat-card${tone ? ` ${tone}` : ""}`}>
      <p className="metric-label">{label}</p>
      <strong>{value}</strong>
      <p className="muted-copy">{note}</p>
    </article>
  );
}

function LineChart({ values, strokeClass }) {
  const width = 620;
  const height = 230;
  const padding = 18;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const points = values.map((value, index) => {
    const x = padding + (index * (width - (padding * 2)) / Math.max(values.length - 1, 1));
    const y = height - padding - (((value - min) / range) * (height - (padding * 2)));
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPoints = `${padding},${height - padding} ${points.join(" ")} ${width - padding},${height - padding}`;

  return (
    <svg className="chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="trend chart">
      <polygon className={`chart-area ${strokeClass}`} points={areaPoints}></polygon>
      <polyline className={`chart-line ${strokeClass}`} points={points.join(" ")}></polyline>
      {values.map((value, index) => {
        const x = padding + (index * (width - (padding * 2)) / Math.max(values.length - 1, 1));
        const y = height - padding - (((value - min) / range) * (height - (padding * 2)));
        return <circle key={`${strokeClass}-${index}`} className={`chart-point ${strokeClass}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r="4"></circle>;
      })}
    </svg>
  );
}

function CreateTeamBars({ rows }) {
  const maxScore = Math.max(...rows.map((row) => row.score), 100);
  return rows.map((row) => {
    const width = Math.round((row.score / maxScore) * 100);
    return (
      <div key={row.team} className="team-bar-row">
        <div className="team-bar-head">
          <span>{row.team}</span>
          <span>{row.score}/100</span>
        </div>
        <div className="team-bar-track">
          <div className="team-bar-fill" style={{ width: `${width}%` }}></div>
        </div>
        <div className="team-bar-meta">
          <span>{row.badge}</span>
          <span>{row.incidents} incidents</span>
        </div>
      </div>
    );
  });
}

function Sidebar({ page, theme, loggedIn, onToggleTheme, onToggleAuth }) {
  const links = [
    { id: "dashboard", label: "Main Dashboard", href: "/" },
    { id: "staff", label: "Staff Insights", href: "/staff-insights" },
    { id: "food", label: "Food Waste", href: "/food-waste" },
    { id: "prediction", label: "Prediction Lab", href: "/prediction-lab" },
    { id: "uploads", label: "ESG Passport Hub", href: "/esg-passport-hub" }
  ];

  return (
    <aside className="sidebar reference-sidebar">
      <div className="sidebar-brand-card">
        <div className="brand-mark">
          <img src="/Logo.jpg" alt="EnergyLens F&B AI logo" />
        </div>
        <div className="sidebar-brand-copy">
          <strong>EnergyLens F&amp;B AI</strong>
          <span>Restaurant Sustainability Control</span>
        </div>
      </div>

      <nav className="sidebar-group">
        {links.map((link, index) => (
          <NavLink
            key={link.id}
            to={link.href}
            end={link.href === "/"}
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            <span className="nav-index">{String(index + 1).padStart(2, "0")}</span>
            <span className="nav-label">{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <button className="theme-toggle sidebar-theme-toggle" id="theme-toggle" type="button" onClick={onToggleTheme}>
        {themeToggleLabel(theme)}
      </button>

      <div className="sidebar-auth-card">
        <div className="sidebar-auth-copy">
          <span>Session</span>
          <strong>{loggedIn ? "Logged in" : "Logged out"}</strong>
        </div>
        <button className="sidebar-auth-button" id="auth-toggle" type="button" onClick={onToggleAuth}>
          {loggedIn ? "Logout" : "Login"}
        </button>
      </div>
    </aside>
  );
}

function PageTabs() {
  const tabs = [
    { label: "Overview", href: "/" },
    { label: "Staff Insights", href: "/staff-insights" },
    { label: "Food Waste", href: "/food-waste" },
    { label: "Prediction Lab", href: "/prediction-lab" },
    { label: "ESG Passport Hub", href: "/esg-passport-hub" }
  ];

  return (
    <nav className="page-tabs">
      {tabs.map((tab) => (
        <NavLink key={tab.href} to={tab.href} end={tab.href === "/"} className={({ isActive }) => `page-tab${isActive ? " active" : ""}`}>
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}

function PageHero({ page, profile, month, onMonthChange }) {
  const meta = pageMeta(page);
  const snapshot = page === "dashboard" ? dashboardScenario(profile) : null;
  const heroTitle = page === "dashboard" ? profile.name : meta.title;
  const heroSubtitle = page === "dashboard" ? `${profile.location} / ${profile.descriptor}` : meta.description;
  const esgScoreValue = snapshot ? snapshot.currentGreenScore : profile.greenScore;

  return (
    <section className="page-hero-card">
      <div className="page-hero-main">
        <div className="hero-logo">
          <img src="/Restaurant_Logo.jpg" alt={`${profile.name} logo`} />
        </div>
        <div className="hero-copy">
          <h2>{heroTitle}</h2>
          <p className="muted-copy">{heroSubtitle}</p>
        </div>
      </div>
      <div className="page-hero-meta">
        <div className="hero-meta-item hero-meta-status">
          <span>Status</span>
          <strong className="hero-status">Active</strong>
        </div>
        <label className="hero-select hero-meta-month">
          <span>Month</span>
          <select id="month-select" value={month} onChange={onMonthChange}>
            {data.months.map((monthOption) => (
              <option key={monthOption} value={monthOption}>
                {monthOption}
              </option>
            ))}
          </select>
        </label>
        <div className="hero-meta-item hero-meta-metric">
          <span>ESG score</span>
          <strong>{esgScoreValue}/100</strong>
        </div>
      </div>
    </section>
  );
}

function AISummaryCard({ profile, showSimulation, onToggleSimulation }) {
  const snapshot = dashboardScenario(profile);

  return (
    <section className="card ai-summary-card">
      <div className="card-head">
        <div>
          <p className="section-kicker">AI Insight</p>
          <h3>Monthly AI Summary</h3>
        </div>
      </div>
      <div className="ai-summary-grid">
        <div className="ai-summary-panel">
          <p className="ai-summary-copy">{snapshot.aiInsightCopy}</p>
          <div className="behavior-insight-card">
            <span className="category-pill behavior-pill">{snapshot.behaviorTitle}</span>
            <p>{snapshot.behaviorText}</p>
          </div>
        </div>
        <div className="simulation-panel">
          <button className="primary-button simulate-impact-button" id="simulate-impact" type="button" onClick={onToggleSimulation}>
            {`${icons.play} Simulate Impact`}
          </button>
          <p className="muted-copy">Digital twin preview for the current action plan.</p>
          {showSimulation ? (
            <div className="simulation-output">
              <p>If all recommendations are applied:</p>
              <strong>
                {icons.money} Save {logic.formatCurrency(snapshot.simulatedSavings).replace("RM ", "RM")}/month
              </strong>
              <strong>
                {icons.leaf} Reduce {snapshot.simulatedCarbonKg} kg CO<sub>2</sub>
              </strong>
              <strong>
                {icons.trophy} ESG Score: {snapshot.currentGreenScore} -&gt; {snapshot.projectedGreenScore}
              </strong>
            </div>
          ) : (
            <div className="simulation-placeholder">Preview cost, carbon, and score uplift before taking action.</div>
          )}
        </div>
      </div>
    </section>
  );
}

function AlertHero({ profile }) {
  const snapshot = dashboardScenario(profile);
  const topAlert = snapshot.topAlert;

  if (!topAlert) {
    return null;
  }

  return (
    <section className="alert-hero">
      <div className="alert-hero-main">
        <div className="alert-hero-meta">
          <span className="alert-badge">{`${icons.alert} High Priority Issue`}</span>
          <span className="category-pill alert-pill">AI Detected</span>
        </div>
        <h3 className="alert-hero-title">{snapshot.topIssueProblem}</h3>
        <div className="issue-flow-grid">
          <div className="issue-step-card">
            <span>Problem</span>
            <strong>{snapshot.topIssueProblem}</strong>
          </div>
          <div className="issue-step-card">
            <span>Impact</span>
            <strong>{snapshot.topIssueImpact}</strong>
          </div>
          <div className="issue-step-card">
            <span>Action</span>
            <strong>{snapshot.topIssueFix}</strong>
          </div>
        </div>
        <div className="alert-hero-actions">
          <span className="hero-action-label">Cause</span>
          <strong>{snapshot.topIssueCause}</strong>
        </div>
        <div className="explainability-note">
          <span className="hero-action-label">Why AI Suggests This</span>
          <p className="muted-copy">{snapshot.explainabilityText}</p>
        </div>
      </div>
      <div className="alert-hero-impact">
        <div className="impact-tile">
          <p className="metric-label">Impact</p>
          <strong>{logic.formatCurrency(topAlert.monthlyLossRM)}</strong>
          <span>Monthly loss if unresolved</span>
        </div>
        <div className="impact-tile">
          <p className="metric-label">Carbon</p>
          <strong>{formatCarbonImpact(topAlert.carbonKg)}</strong>
          <span>Linked to after-hours load</span>
        </div>
        <div className="impact-tile">
          <p className="metric-label">Energy</p>
          <strong>{topAlert.kwhLoss} kWh</strong>
          <span>Above the expected closing baseline</span>
        </div>
      </div>
    </section>
  );
}

function ApplianceDetailCard({ appliance }) {
  const detailTone = appliance.priority === "high" ? "high" : appliance.priority === "medium" ? "medium" : "normal";
  const badgeClass = appliance.priority === "high" ? "critical" : appliance.priority;
  const badgeLabel = appliance.priority === "high" ? "High Priority" : appliance.priority === "medium" ? "Moderate" : "Stable";

  return (
    <aside className={`appliance-detail-card ${detailTone}`}>
      <div className="appliance-detail-head">
        <div>
          <p className="section-kicker">Selected appliance</p>
          <h4>{appliance.label}</h4>
          <p className="muted-copy">
            {appliance.zone} / {appliance.owner}
          </p>
        </div>
        <span className={`badge ${badgeClass}`}>{badgeLabel}</span>
      </div>
      <p className="appliance-detail-summary">{appliance.summary}</p>
      <div className="detail-stat-grid">
        <div className="detail-stat"><span>Live usage</span><strong>{appliance.currentLoadKw.toFixed(1)} kW</strong></div>
        <div className="detail-stat"><span>Expected baseline</span><strong>{appliance.baselineLoadKw.toFixed(1)} kW</strong></div>
        <div className="detail-stat"><span>After-hours runtime</span><strong>{appliance.afterHoursMinutes ? `${appliance.afterHoursMinutes} min` : "None"}</strong></div>
        <div className="detail-stat"><span>Weekly incidents</span><strong>{appliance.weeklyIncidents}</strong></div>
        <div className="detail-stat"><span>Estimated loss</span><strong>{appliance.monthlyLossRM ? logic.formatCurrency(appliance.monthlyLossRM) : "Low"}</strong></div>
        <div className="detail-stat">
          <span>Carbon impact</span>
          <strong>
            {appliance.carbonKg ? (
              <>
                {appliance.carbonKg} kg CO<sub>2</sub>
              </>
            ) : (
              "Stable"
            )}
          </strong>
        </div>
      </div>
      <div className="detail-block">
        <p className="section-kicker">Why AI flagged this</p>
        <p className="muted-copy">{appliance.usageNote}</p>
      </div>
      <div className="detail-block">
        <p className="section-kicker">AI reasoning</p>
        <div className="detail-reason-list">
          {appliance.aiReasoning.map((reason, index) => (
            <div key={`${appliance.id}-reason-${index}`} className="detail-reason-item">
              {reason}
            </div>
          ))}
        </div>
      </div>
      <div className="detail-block">
        <p className="section-kicker">Recommended next step</p>
        <div className="detail-callout">{appliance.recommendation}</div>
      </div>
      <p className="detail-footnote">Last seen at {appliance.lastChecked} / Usage state based on mock sensors and AI simulation.</p>
    </aside>
  );
}

function KitchenLayoutPanel({ profile, selectedApplianceId, onSelectAppliance }) {
  const layoutData = getKitchenLayoutData(profile);
  const selected = getSelectedAppliance(layoutData, selectedApplianceId);
  const highCount = layoutData.appliances.filter((appliance) => appliance.priority === "high").length;
  const moderateCount = layoutData.appliances.filter((appliance) => appliance.priority === "medium").length;
  const totalMonthlyLoss = layoutData.appliances.reduce((sum, appliance) => sum + (appliance.monthlyLossRM || 0), 0);

  return (
    <Card title="Restaurant Layout" subtitle="Live appliance view" className="kitchen-layout-card">
      <div className="layout-hero-wrap">
        <div className="layout-hero-sidebar">
          <div className="layout-hero-stats">
            <div className="layout-hero-stat"><span>High priority</span><strong>{highCount} appliances</strong></div>
            <div className="layout-hero-stat"><span>Moderate risk</span><strong>{moderateCount} appliances</strong></div>
            <div className="layout-hero-stat"><span>Estimated loss</span><strong>{logic.formatCurrency(totalMonthlyLoss)}/month</strong></div>
            <div className="layout-hero-stat"><span>AI updated</span><strong>{data.currentDateLabel}</strong></div>
          </div>
          <ApplianceDetailCard appliance={selected} />
        </div>

        <div className="kitchen-layout-map-column">
          <div className="kitchen-layout-board">
            {layoutData.zones.map((zone) => (
              <div
                key={zone.label}
                className="kitchen-zone"
                style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
              >
                <span>{zone.label}</span>
              </div>
            ))}

            {layoutData.appliances.map((appliance) => (
              <button
                key={appliance.id}
                type="button"
                className={`appliance-marker ${appliance.priority}${selected.id === appliance.id ? " selected" : ""}`}
                data-appliance-id={appliance.id}
                style={{ left: `${appliance.x}%`, top: `${appliance.y}%`, width: `${appliance.w}%`, height: `${appliance.h}%` }}
                onClick={() => onSelectAppliance(appliance.id)}
              >
                <span className="appliance-marker-label">{appliance.shortLabel}</span>
                <div className="appliance-tooltip">
                  <strong>{appliance.label}</strong>
                  <span>{appliance.priority.toUpperCase()} / {appliance.currentLoadKw.toFixed(1)} kW live</span>
                  <span>{appliance.zone} / {appliance.owner}</span>
                </div>
              </button>
            ))}
          </div>

          <div className="kitchen-layout-legend">
            <span><i className="legend-dot high"></i> High Priority</span>
            <span><i className="legend-dot medium"></i> Moderate</span>
            <span><i className="legend-dot normal"></i> Stable</span>
            <span className="layout-hint">Hover for quick details / click any appliance for AI reasoning.</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

function PriorityActionsCard({ profile }) {
  const snapshot = dashboardScenario(profile);

  return (
    <Card title="Priority Actions" subtitle="Action watchlist" className="action-list-card">
      <div className="action-stack">
        {profile.recommendations.map((recommendation, index) => {
          const priorityClass = recommendation.priority.toLowerCase();
          const title = recommendation.category === "Staff Behavior" ? `${icons.chef} Behavior Insight (AI Detected)` : recommendation.title;
          const detail = recommendation.category === "Staff Behavior" ? snapshot.behaviorText : recommendation.detail;

          return (
            <article key={`${recommendation.category}-${index}`} className={`action-card ${priorityClass}`}>
              <span className={`badge action-card-badge ${priorityClass}`}>{recommendation.priority}</span>
              <div className="action-card-main">
                <span className="action-card-rank">Top action {index + 1}</span>
                <strong>{title}</strong>
                <p className="muted-copy">{detail}</p>
              </div>
              <div className="action-card-side">
                <strong>{logic.formatCurrency(recommendation.savingsRM)}</strong>
                <span>{recommendation.impactLabel}</span>
              </div>
            </article>
          );
        })}
      </div>
    </Card>
  );
}

function TeamPerformanceCard({ profile }) {
  const snapshot = dashboardScenario(profile);
  return (
    <Card title="Team Performance" subtitle="Shift behavior">
      <div className="behavior-insight-card compact">
        <span className="category-pill behavior-pill">{snapshot.behaviorTitle}</span>
        <p>{snapshot.behaviorText}</p>
      </div>
      <div className="split-bars-card">
        {profile.leaderboard.map((team) => {
          const trend = leaderboardTrend(team);
          return (
            <div key={team.team} className="split-bar-row">
              <div className="split-bar-head">
                <span>{team.team}</span>
                <span>{team.score}/100 / {team.incidents} incidents</span>
              </div>
              <div className="split-bar-track">
                <div className="split-bar-fill score" style={{ width: `${team.score}%` }}></div>
              </div>
              <div className="split-bar-foot">
                <span>{team.badge} / {team.incidents} incidents</span>
                <span className={`trend-pill ${trend.direction}`}>{trend.label}</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function PriorityAppliancesCard({ profile, selectedApplianceId, onSelectAppliance }) {
  const layoutData = getKitchenLayoutData(profile);
  const selected = getSelectedAppliance(layoutData, selectedApplianceId);
  const priorityRank = { high: 3, medium: 2, normal: 1 };
  const watchlist = layoutData.appliances
    .slice()
    .sort((left, right) => {
      if (priorityRank[right.priority] !== priorityRank[left.priority]) {
        return priorityRank[right.priority] - priorityRank[left.priority];
      }
      if ((right.monthlyLossRM || 0) !== (left.monthlyLossRM || 0)) {
        return (right.monthlyLossRM || 0) - (left.monthlyLossRM || 0);
      }
      return right.currentLoadKw - left.currentLoadKw;
    })
    .slice(0, 5);

  return (
    <Card title="Priority Appliances" subtitle="Device watchlist" className="watchlist-card">
      <div className="watchlist-stack">
        {watchlist.map((appliance) => {
          const badgeClass = appliance.priority === "high" ? "critical" : appliance.priority;
          const statusLabel = appliance.priority === "high" ? "High" : appliance.priority === "medium" ? "Moderate" : "Stable";
          return (
            <button
              key={appliance.id}
              type="button"
              className={`appliance-watch-row ${appliance.priority}${selected.id === appliance.id ? " selected" : ""}`}
              onClick={() => onSelectAppliance(appliance.id)}
            >
              <div className="watch-row-main">
                <strong>{appliance.label}</strong>
                <span>{appliance.zone} / {appliance.owner}</span>
              </div>
              <div className="watch-row-side">
                <span className={`badge ${badgeClass}`}>{statusLabel}</span>
                <strong>{appliance.currentLoadKw.toFixed(1)} kW</strong>
                <span>{appliance.monthlyLossRM ? `${logic.formatCurrency(appliance.monthlyLossRM)}/mo` : "Within baseline"}</span>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function DashboardPage({ profile, showSimulation, onToggleSimulation, selectedApplianceId, onSelectAppliance }) {
  const snapshot = dashboardScenario(profile);

  return (
    <>
      <div className="dashboard-overview-stack">
        <AISummaryCard profile={profile} showSimulation={showSimulation} onToggleSimulation={onToggleSimulation} />

        <div className="dashboard-metric-grid">
          <MetricCard label={`${icons.money} Savings`} value={logic.formatCurrency(profile.potentialSavings)} note="Top actions ranked by cost & carbon impact." tone="savings" extraClass="primary-metric" />
          <MetricCard label={`${icons.leaf} Carbon`} value={<CarbonValue tons={profile.carbonEstimate} />} note="Estimated monthly carbon footprint." tone="carbon" extraClass="primary-metric" />
          <MetricCard label={`${icons.zap} Energy`} value={logic.formatKwh(profile.monthlyEnergy)} note="After-hours load is the biggest energy drag." tone="energy" extraClass="primary-metric" />
        </div>

        <div className="dashboard-secondary-grid">
          <SecondaryStat label="Predicted food waste" value={logic.formatKg(profile.foodWaste)} note={snapshot.foodWasteDriver} tone="waste" />
          <SecondaryStat label="Current ESG score" value={`${snapshot.currentGreenScore}/100`} note="Before recommendation rollout" tone="score" />
          <SecondaryStat label="AI update" value={data.currentDateLabel} note="Live prototype snapshot" tone="mini" />
        </div>

        <AlertHero profile={profile} />
        <KitchenLayoutPanel profile={profile} selectedApplianceId={selectedApplianceId} onSelectAppliance={onSelectAppliance} />
      </div>

      <div className="dashboard-bottom-grid">
        <PriorityActionsCard profile={profile} />
        <TeamPerformanceCard profile={profile} />
        <PriorityAppliancesCard profile={profile} selectedApplianceId={selectedApplianceId} onSelectAppliance={onSelectAppliance} />
      </div>
    </>
  );
}

function StaffInsightsPage({ restaurantId, month, shift, onShiftChange }) {
  const insights = logic.getStaffInsights(restaurantId, month, shift);
  const shiftOptions = ["All shifts", "AM", "PM", "Closing"];

  return (
    <>
      <div className="segmented">
        {shiftOptions.map((option) => (
          <button key={option} className={`segment-button${shift === option ? " active" : ""}`} data-shift={option} type="button" onClick={() => onShiftChange(option)}>
            {option}
          </button>
        ))}
      </div>

      <div className="content-grid two-up">
        <Card title="Behavior Score by Team" subtitle="Compare teams">
          {insights.comparison.length ? <CreateTeamBars rows={insights.comparison} /> : <div className="empty-state">No team score data for this shift yet.</div>}
        </Card>

        <Card title="AI Nudges" subtitle="Coach the team">
          <div className="stack">
            {insights.nudges.map((nudge, index) => (
              <article key={`${nudge.team}-${index}`} className={`nudge-card ${nudge.tone}`}>
                <span className="category-pill">{nudge.team}</span>
                <p>{nudge.text}</p>
              </article>
            ))}
          </div>
        </Card>
      </div>

      <div className="content-grid two-up">
        <Card title="Repeated Waste Incidents" subtitle="Waste patterns">
          {insights.incidents.length ? (
            <div className="incident-grid">
              {insights.incidents.map((incident, index) => (
                <article key={`${incident.team}-${incident.label}-${index}`} className="insight-card">
                  <div className="recommendation-meta">
                    <span className={`badge ${incident.severity}`}>{incident.severity}</span>
                    <span className="category-pill">{incident.team}</span>
                  </div>
                  <h4>{incident.label}</h4>
                  <p className="muted-copy">{incident.count} repeats this month</p>
                  <p className="impact-copy">{incident.nudge}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No repeated incidents for this shift.</div>
          )}
        </Card>

        <Card title="After-Hours Activity" subtitle="Track after close">
          {insights.activity.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Team</th>
                    <th>Device</th>
                    <th>Duration</th>
                    <th>kWh</th>
                  </tr>
                </thead>
                <tbody>
                  {insights.activity.map((row, index) => (
                    <tr key={`${row.day}-${row.team}-${index}`}>
                      <td>{row.day}</td>
                      <td>{row.team}</td>
                      <td>{row.device}</td>
                      <td>{row.durationMinutes} min</td>
                      <td>{row.kwh}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No after-hours activity logged for this shift.</div>
          )}
        </Card>
      </div>

      <Card title="Behavior Scoreboard" subtitle="Engage">
        <div className="scoreboard-grid">
          {insights.profile.leaderboard.map((team) => (
            <article key={team.team} className="team-score-card">
              <p className="metric-label">{team.team}</p>
              <h4>{team.score}/100</h4>
              <p className="muted-copy">{team.badge} / {team.incidents} incidents / {team.points} pts</p>
            </article>
          ))}
        </div>
      </Card>
    </>
  );
}

function FoodWastePage({ restaurantId, month, item, range, onItemChange, onRangeChange }) {
  const forecast = logic.getFoodForecast(restaurantId, item, month, range);
  const wasteBars = buildWasteBars(forecast);

  return (
    <>
      <div className="content-grid food-top-row">
        <Card title="Menu Item" subtitle="Choose a product">
          <label className="field full-width">
            <span>Item selector</span>
            <select id="item-select" value={item} onChange={(event) => onItemChange(event.target.value)}>
              {data.menuItems.map((menuItem) => (
                <option key={menuItem} value={menuItem}>
                  {menuItem}
                </option>
              ))}
            </select>
          </label>
          <div className="segmented tight">
            <button className={`segment-button${range === 7 ? " active" : ""}`} type="button" onClick={() => onRangeChange(7)}>
              Last 7 days
            </button>
            <button className={`segment-button${range === 30 ? " active" : ""}`} type="button" onClick={() => onRangeChange(30)}>
              Last 30 days
            </button>
          </div>
        </Card>

        <Card title="Forecast Summary" subtitle="AI output">
          <div className="forecast-summary">
            <div><span className="metric-label">Predicted demand tomorrow</span><strong>{forecast.predictedDemand} units</strong></div>
            <div><span className="metric-label">Suggested prep quantity</span><strong>{forecast.recommendedPrep} units</strong></div>
            <div><span className="metric-label">Expected waste reduction</span><strong>{logic.formatPercent(forecast.wasteReduction)}</strong></div>
            <div><span className="metric-label">Risk tag</span><strong>{forecast.riskLevel}</strong></div>
          </div>
        </Card>
      </div>

      <div className="content-grid two-up">
        <Card title="Food Wastage Trend" subtitle="Projected avoidable waste">
          <BarChart bars={wasteBars} tone="amber" footerLeft={`${range}-day wastage view`} footerRight={item} valueSuffix="kg" />
        </Card>

        <Card title="Prep Recommendation" subtitle="Suggested action">
          <article className="forecast-card">
            <span className="category-pill">AI recommendation</span>
            <h4>{forecast.suggestedAction}</h4>
            <p className="muted-copy">Prepare {forecast.recommendedPrep} units instead of {forecast.defaultPrep} to lower avoidable waste.</p>
            <div className="recommendation-impact">
              <span>{forecast.expectedWasteKg} kg less waste</span>
              <span>{logic.formatPercent(forecast.wasteReduction)} reduction</span>
              <span>{forecast.riskLevel}</span>
            </div>
          </article>
          <div className="confidence-note">{forecast.confidenceNote}</div>
        </Card>
      </div>

      <Card title="Menu Watchlist" subtitle="Compare items">
        <div className="scoreboard-grid">
          {data.menuItems.map((menuItem) => {
            const itemForecast = logic.getFoodForecast(restaurantId, menuItem, month, 30);
            return (
              <article key={menuItem} className={`team-score-card${menuItem === item ? " selected" : ""}`}>
                <p className="metric-label">{menuItem}</p>
                <h4>{itemForecast.predictedDemand} units</h4>
                <p className="muted-copy">Prep {itemForecast.recommendedPrep} / {logic.formatPercent(itemForecast.wasteReduction)} waste reduction</p>
              </article>
            );
          })}
        </div>
      </Card>
    </>
  );
}

function PredictionPage({ profile, twinSettings, twinSimulationRan, onTwinSettingChange, onRunTwinSimulation }) {
  const twin = buildDigitalTwin(profile, twinSettings);
  const nextMilestoneText = twin.liveEsgScore >= 85
    ? "GOLD unlocked (+ Bank Loan Eligible)"
    : `GOLD (85/100) ${icons.trophy} (${twin.nextMilestoneDelta} points away)`;

  return (
    <>
      <section className="card tycoon-header-card">
        <div className="tycoon-header-copy">
          <p className="section-kicker">Digital Twin</p>
          <h3>{profile.name}'s Digital Twin {icons.globe}</h3>
          <p className="muted-copy">Status: Synced with this month's operating data and AI assumptions.</p>
        </div>
        <div className="tycoon-header-meta">
          <div className="tycoon-meta-item">
            <span>Status</span>
            <strong>Synced</strong>
          </div>
          <div className="tycoon-meta-item">
            <span>Current ESG score</span>
            <strong>{twin.liveTier.label} ({twin.liveEsgScore}/100)</strong>
          </div>
          <div className="tycoon-meta-item wide">
            <span>Next milestone</span>
            <strong>{nextMilestoneText}</strong>
          </div>
        </div>
      </section>

      <div className="prediction-grid">
        <Card title="What-If Control Deck" subtitle="The controls" className="tycoon-controls-card">
          <div className="control-group">
            <p className="section-kicker">Operation switches</p>
            <ToggleControl
              label="Shift Prep Time to 6:00 AM"
              checked={twinSettings.shiftPrepTime}
              hint="AI Hint: Reduces peak energy tariff costs by 18%."
              onChange={(value) => onTwinSettingChange("shiftPrepTime", value)}
            />
            <ToggleControl
              label="Automate Off-Hour Power"
              checked={twinSettings.automateOffHourPower}
              hint="AI Hint: Ensures 100% 'Zero-Waste Close' rating."
              onChange={(value) => onTwinSettingChange("automateOffHourPower", value)}
            />
            <ToggleControl
              label="Switch to Biodegradable Packaging"
              checked={twinSettings.biodegradablePackaging}
              hint="AI Hint: Increases packaging cost by 8% | Decreases scope 3 carbon by 12%."
              onChange={(value) => onTwinSettingChange("biodegradablePackaging", value)}
            />
          </div>

          <div className="control-group">
            <p className="section-kicker">Strategy sliders</p>
            <SliderControl
              label="Supplier Localism"
              value={twinSettings.supplierLocalism}
              min={0}
              max={100}
              suffix="%"
              hint={`Current Set: ${twinSettings.supplierLocalism}% local. Moving to 90% reduces delivery emissions, but increases source cost by 5%.`}
              onChange={(value) => onTwinSettingChange("supplierLocalism", value)}
            />
            <SliderControl
              label="AC Set Point"
              value={twinSettings.acSetPoint}
              min={20}
              max={26}
              suffix="°C"
              hint="Raising to 24°C saves RM 120/month with zero comfort impact."
              onChange={(value) => onTwinSettingChange("acSetPoint", value)}
            />
          </div>

          <div className="control-group">
            <p className="section-kicker">Investment options</p>
            <div className="investment-stack">
              <button type="button" className={`investment-button${twinSettings.solarArray ? " active" : ""}`} onClick={() => onTwinSettingChange("solarArray", !twinSettings.solarArray)}>
                Install 5kW Solar Array <span>Est. Cost: RM 15k</span>
              </button>
              <button type="button" className={`investment-button${twinSettings.upgradeChiller ? " active" : ""}`} onClick={() => onTwinSettingChange("upgradeChiller", !twinSettings.upgradeChiller)}>
                Upgrade Chiller (Energy Star) <span>Est. Cost: RM 3k</span>
              </button>
            </div>
          </div>
        </Card>

        <Card title="Live Digital Twin" subtitle="The live simulation" className="tycoon-output-card">
          <div className="gauge-grid">
            <ProfitGauge value={twin.profitGaugeValue} />
            <PlanetGauge value={twin.planetGaugeValue} />
            <LoyaltyGauge value={twin.loyaltyGaugeValue} />
          </div>

          <div className="simulation-hook-card">
            <div>
              <p className="section-kicker">The hook</p>
              <h4>Projected Business Growth (Next 12 Months)</h4>
              <p className="muted-copy">As you move the controls, the gauges update instantly. Run the full simulation to reveal the path to Gold and greener profitability.</p>
            </div>
            <button className="primary-button tycoon-run-button" type="button" onClick={onRunTwinSimulation}>
              RUN 12-MONTH SIMULATION {icons.rocket}
            </button>
          </div>

          {twinSimulationRan ? (
            <ProjectionChart projection={twin.monthlyProjection} />
          ) : (
            <div className="projection-placeholder">
              Turn the controls on the left, then run the 12-month simulation to see ESG score, operating profit, and carbon trajectory together.
            </div>
          )}

          <div className="tycoon-footnote">
            <strong>Decision Intelligence:</strong> This simulation uses the SME's historical energy, behavior, and waste patterns to estimate the next 12 months.
          </div>
        </Card>
      </div>
    </>
  );
}

function UploadBox({ id, label, note, accept, onChange, onPrototypeClick }) {
  return (
    <label
      className="upload-box"
      htmlFor={id}
      onClick={() => {
        onPrototypeClick(label);
      }}
    >
      <input
        type="file"
        id={id}
        accept={accept}
        hidden
        onChange={(event) => {
          onChange(event.target.files);
          event.target.value = "";
        }}
      />
      <span className="upload-tag">{label}</span>
      <h4>Upload {label}</h4>
      <p className="muted-copy">{note}</p>
      <span className="upload-cta">Choose file</span>
    </label>
  );
}

function UploadReportsPage({ profile, restaurantId, month, uploads, onUpload, onExportReport, twinSettings }) {
  const summary = logic.getUploadSummary(restaurantId, month, uploads);
  const [prototypeMessage, setPrototypeMessage] = useState("");
  const twin = buildDigitalTwin(profile, twinSettings);
  const passport = buildPassportModel(profile, twin);
  const summaryTrend = buildSummaryTrend(summary, passport.score);

  function handlePrototypeClick(label) {
    setPrototypeMessage(
      `${label} is currently shown as a prototype flow. We will fully implement live upload, parsing, and processing if we are selected.`
    );
  }

  return (
    <>
      <section className="card passport-hero-card">
        <div className="passport-hero-top">
          <CircleScoreGauge score={passport.score} rating={passport.rating} />
          <div className="passport-hero-copy">
            <p className="section-kicker">ESG Passport</p>
            <h3>{passport.rating.label} Rating {passport.rating.icon}</h3>
            <p className="muted-copy">
              +{passport.scoreDelta} points since last month. You are {passport.pointsToGold} points away from Gold status and a 0.5% interest rate reduction.
            </p>
          </div>
          <div className="passport-live-card-grid">
            {passport.liveCards.map((card) => (
              <article key={card.label} className="passport-live-card">
                <span className="metric-label">{card.label}</span>
                <strong>{card.value}</strong>
                <p className="muted-copy">{card.note}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="passport-badge-gallery">
          {passport.badges.map((badge) => (
            <article key={badge.title} className={`passport-badge-card${badge.active ? " active" : " locked"}`}>
              <strong>{badge.title}</strong>
              <span>{badge.active ? "Glowing / Active" : badge.note}</span>
            </article>
          ))}
        </div>

        <div className="passport-action-strip">
          <div>
            <button className="primary-button passport-report-button" type="button" onClick={onExportReport}>
              {icons.document} Generate Bank-Ready ESG Report
            </button>
            <p className="muted-copy">Verified by CarbonTwin AI for Green Loan Applications.</p>
          </div>
          <div className="passport-social-card">
            <strong>Top 10% of sustainable cafes in KL {icons.trophy}</strong>
            <span>Share your impact on Instagram Stories.</span>
          </div>
        </div>
      </section>

      <div className="workflow-strip">
        <span>1. Upload utility bill</span>
        <span>2. Upload sales CSV</span>
        <span>3. Detect anomalies</span>
        <span>4. Generate ESG passport</span>
      </div>

      {prototypeMessage ? (
        <div className="prototype-note" role="status" aria-live="polite">
          <strong>Prototype notice</strong>
          <span>{prototypeMessage}</span>
        </div>
      ) : null}

      <div className="content-grid three-up">
        <UploadBox
          id="utility-upload"
          label="Utility bill"
          note="Upload a PDF or CSV to simulate monthly electricity analysis."
          accept=".pdf,.csv"
          onChange={(files) => onUpload("Utility bill", files)}
          onPrototypeClick={handlePrototypeClick}
        />
        <UploadBox
          id="sales-upload"
          label="Sales CSV"
          note="Drop simple sales history for menu-level food waste forecasting."
          accept=".csv"
          onChange={(files) => onUpload("Sales CSV", files)}
          onPrototypeClick={handlePrototypeClick}
        />
        <UploadBox
          id="waste-upload"
          label="Waste log"
          note="Optional: add a waste log to improve the quick summary."
          accept=".csv,.xlsx,.txt"
          onChange={(files) => onUpload("Waste log", files)}
          onPrototypeClick={handlePrototypeClick}
        />
      </div>

      <div className="content-grid two-up">
        <Card title="Uploaded Files" subtitle="Input data">
          {uploads.length ? (
            <div className="stack">
              {uploads.map((file) => (
                <article key={file.id} className="file-row">
                  <div>
                    <p className="metric-label">{file.kind}</p>
                    <h4>{file.name}</h4>
                    <p className="muted-copy">{Math.max(1, Math.round(file.size / 1024))} KB / uploaded {file.uploadedAt}</p>
                  </div>
                  <span className="category-pill">Ready</span>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No files uploaded yet.</div>
          )}
        </Card>

        <Card title="Generated Quick Summary" subtitle="Live score cards, status, and proof">
          <div className="summary-grid">
            <MetricCard label="Alerts detected" value={String(summary.alertsDetected)} note="After-hours anomalies and waste patterns found." tone="mini" />
            <MetricCard label="High-priority actions" value={String(summary.highPriorityRecommendations)} note="Immediate fixes to highlight in the demo." tone="mini" />
            <MetricCard label="Predicted savings" value={`${logic.formatCurrency(summary.predictedSavings)}/month`} note="Estimated monthly savings if top actions are completed." tone="mini" />
            <MetricCard label="Estimated CO2 reduction" value={`${summary.carbonReductionPct}%`} note="Based on the current action set and alert impact." tone="mini" />
          </div>
          <BarChart bars={summaryTrend} tone="cyan" footerLeft="Passport readiness snapshot" footerRight={`${passport.rating.label} trajectory`} />
          <p className="summary-copy">{summary.quickSummary}</p>
          <button className="primary-button" id="export-report" type="button" onClick={onExportReport}>
            {icons.document} Generate Bank-Ready ESG Report
          </button>
          <p className="muted-copy" id="export-status">Creates a bank-ready ESG summary for the selected restaurant.</p>
        </Card>
      </div>
    </>
  );
}

function AppShell() {
  const location = useLocation();
  const page = routeToPage(location.pathname);
  const [state, setState] = useState(loadState);
  const profile = logic.getRestaurantProfile(state.restaurantId, state.month);
  const uploads = state.uploads[state.restaurantId] || [];

  useEffect(() => {
    document.body.setAttribute("data-theme", state.theme);
    document.body.setAttribute("data-page", page);
    document.title = pageTitle(page, profile);
  }, [page, profile, state.theme]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, [state]);

  function updateState(updater) {
    setState((current) => (typeof updater === "function" ? updater(current) : { ...current, ...updater }));
  }

  function handleUpload(kind, fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) {
      return;
    }

    updateState((current) => {
      const nextUploads = { ...current.uploads };
      const currentUploads = [...(nextUploads[current.restaurantId] || [])];
      files.forEach((file) => {
        currentUploads.unshift({
          id: `${kind.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          kind,
          name: file.name,
          size: file.size || 1024,
          uploadedAt: new Date().toLocaleTimeString("en-MY", { hour: "numeric", minute: "2-digit" })
        });
      });
      nextUploads[current.restaurantId] = currentUploads;
      return { ...current, uploads: nextUploads };
    });
  }

  function handleExportReport() {
    const report = logic.buildManagerReport(state.restaurantId, state.month, uploads);
    const blob = new Blob([report], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `energylens-${state.restaurantId}-${state.month.toLowerCase().replace(/\s+/g, "-")}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="shell">
      <Sidebar
        page={page}
        theme={state.theme}
        loggedIn={state.loggedIn}
        onToggleTheme={() => updateState((current) => ({ ...current, theme: current.theme === "dark" ? "light" : "dark" }))}
        onToggleAuth={() => updateState((current) => ({ ...current, loggedIn: !current.loggedIn }))}
      />

      <main className="main-panel">
        <PageHero
          page={page}
          profile={profile}
          month={state.month}
          onMonthChange={(event) => updateState((current) => ({ ...current, month: event.target.value, showSimulation: false, twinSimulationRan: false }))}
        />
        <PageTabs />

        <section className="page-content">
          <Routes>
            <Route
              path="/"
              element={
                <DashboardPage
                  profile={profile}
                  showSimulation={state.showSimulation}
                  onToggleSimulation={() => updateState((current) => ({ ...current, showSimulation: !current.showSimulation }))}
                  selectedApplianceId={state.selectedApplianceId}
                  onSelectAppliance={(id) => updateState((current) => ({ ...current, selectedApplianceId: id }))}
                />
              }
            />
            <Route
              path="/staff-insights"
              element={
                <StaffInsightsPage
                  restaurantId={state.restaurantId}
                  month={state.month}
                  shift={state.shift}
                  onShiftChange={(shift) => updateState((current) => ({ ...current, shift }))}
                />
              }
            />
            <Route
              path="/food-waste"
              element={
                <FoodWastePage
                  restaurantId={state.restaurantId}
                  month={state.month}
                  item={state.item}
                  range={state.range}
                  onItemChange={(item) => updateState((current) => ({ ...current, item }))}
                  onRangeChange={(range) => updateState((current) => ({ ...current, range }))}
                />
              }
            />
            <Route
              path="/prediction-lab"
              element={
                <PredictionPage
                  profile={profile}
                  twinSettings={state.twinSettings}
                  twinSimulationRan={state.twinSimulationRan}
                  onTwinSettingChange={(key, value) =>
                    updateState((current) => ({
                      ...current,
                      twinSettings: {
                        ...current.twinSettings,
                        [key]: value
                      }
                    }))
                  }
                  onRunTwinSimulation={() => updateState((current) => ({ ...current, twinSimulationRan: true }))}
                />
              }
            />
            <Route
              path="/esg-passport-hub"
              element={
                <UploadReportsPage
                  profile={profile}
                  restaurantId={state.restaurantId}
                  month={state.month}
                  uploads={uploads}
                  onUpload={handleUpload}
                  onExportReport={handleExportReport}
                  twinSettings={state.twinSettings}
                />
              }
            />
            <Route path="/upload-reports" element={<Navigate to="/esg-passport-hub" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </section>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppShell />
    </HashRouter>
  );
}
