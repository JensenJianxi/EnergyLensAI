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
  trophy: "\u{1F3C6}"
};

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
      title: "Upload & Reports",
      description: "Simulate the manager workflow from upload to a quick summary."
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
    currentGreenScore: Math.max(54, profile.greenScore - 12),
    projectedGreenScore: profile.greenScore,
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
    return "EnergyLens | Upload & Reports";
  }
  return `EnergyLens | ${profile.name}`;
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
    { id: "uploads", label: "Upload / Reports", href: "/upload-reports" }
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
    { label: "Reports", href: "/upload-reports" }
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
  const greenScoreValue = snapshot ? snapshot.currentGreenScore : profile.greenScore;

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
          <span>Green score</span>
          <strong>{greenScoreValue}/100</strong>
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
                {icons.trophy} Green Score: {snapshot.currentGreenScore} -&gt; {snapshot.projectedGreenScore}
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
        <div className="dashboard-metric-grid">
          <MetricCard label={`${icons.money} Savings`} value={logic.formatCurrency(profile.potentialSavings)} note="Top actions ranked by cost & carbon impact." tone="savings" extraClass="primary-metric" />
          <MetricCard label={`${icons.leaf} Carbon`} value={<CarbonValue tons={profile.carbonEstimate} />} note="Estimated monthly carbon footprint." tone="carbon" extraClass="primary-metric" />
          <MetricCard label={`${icons.zap} Energy`} value={logic.formatKwh(profile.monthlyEnergy)} note="After-hours load is the biggest energy drag." tone="energy" extraClass="primary-metric" />
        </div>

        <div className="dashboard-secondary-grid">
          <SecondaryStat label="Predicted food waste" value={logic.formatKg(profile.foodWaste)} note={snapshot.foodWasteDriver} tone="waste" />
          <SecondaryStat label="Current green score" value={`${snapshot.currentGreenScore}/100`} note="Before recommendation rollout" tone="score" />
          <SecondaryStat label="AI update" value={data.currentDateLabel} note="Live prototype snapshot" tone="mini" />
        </div>

        <AISummaryCard profile={profile} showSimulation={showSimulation} onToggleSimulation={onToggleSimulation} />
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
        <Card title="Sales Trend" subtitle="Historical demand">
          <div className="chart-wrap">
            <LineChart values={forecast.series} strokeClass="cyan" />
            <div className="chart-footer"><span>{range}-day trend</span><span>{item}</span></div>
          </div>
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

function UploadReportsPage({ restaurantId, month, uploads, onUpload, onExportReport }) {
  const summary = logic.getUploadSummary(restaurantId, month, uploads);
  const [prototypeMessage, setPrototypeMessage] = useState("");

  function handlePrototypeClick(label) {
    setPrototypeMessage(
      `${label} is currently shown as a prototype flow. We will fully implement live upload, parsing, and processing if we are selected.`
    );
  }

  return (
    <>
      <div className="workflow-strip">
        <span>1. Upload utility bill</span>
        <span>2. Upload sales CSV</span>
        <span>3. Detect anomalies</span>
        <span>4. Export manager report</span>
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

        <Card title="Generated Quick Summary" subtitle="Output">
          <div className="summary-grid">
            <MetricCard label="Alerts detected" value={String(summary.alertsDetected)} note="After-hours anomalies and waste patterns found." tone="mini" />
            <MetricCard label="High-priority actions" value={String(summary.highPriorityRecommendations)} note="Immediate fixes to highlight in the demo." tone="mini" />
            <MetricCard label="Predicted savings" value={`${logic.formatCurrency(summary.predictedSavings)}/month`} note="Estimated monthly savings if top actions are completed." tone="mini" />
            <MetricCard label="Estimated CO2 reduction" value={`${summary.carbonReductionPct}%`} note="Based on the current action set and alert impact." tone="mini" />
          </div>
          <p className="summary-copy">{summary.quickSummary}</p>
          <button className="primary-button" id="export-report" type="button" onClick={onExportReport}>
            Export manager report
          </button>
          <p className="muted-copy" id="export-status">Creates a text report for the selected restaurant.</p>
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
          onMonthChange={(event) => updateState((current) => ({ ...current, month: event.target.value, showSimulation: false }))}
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
              path="/upload-reports"
              element={
                <UploadReportsPage
                  restaurantId={state.restaurantId}
                  month={state.month}
                  uploads={uploads}
                  onUpload={handleUpload}
                  onExportReport={handleExportReport}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </section>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
