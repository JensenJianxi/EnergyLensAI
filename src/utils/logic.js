import { data } from "../data/mockData.js";

const emissionFactorTonsPerKwh = 0.00068;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function round(value, decimals = 0) {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function scaleSeries(values, factor) {
  return values.map((value) => Math.max(1, Math.round(value * factor)));
}

function getRestaurantById(restaurantId) {
  return data.restaurants.find((restaurant) => restaurant.id === restaurantId) || data.restaurants[0];
}

function formatClock(decimalHour) {
  const totalMinutes = Math.round(decimalHour * 60);
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function formatKwh(value) {
  return `${value.toLocaleString("en-MY")} kWh`;
}

function formatCarbon(value) {
  return `${value.toFixed(2)} tCO2`;
}

function formatKg(value) {
  return `${value.toLocaleString("en-MY")} kg`;
}

function formatCurrency(value) {
  return `RM ${value.toLocaleString("en-MY")}`;
}

function formatPercent(value) {
  return `${value.toFixed(0)}%`;
}

function average(values) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function variance(values) {
  if (!values.length) {
    return 0;
  }

  const mean = average(values);
  return average(values.map((value) => Math.pow(value - mean, 2)));
}

function detectAfterHoursAlerts(restaurant, monthConfig) {
  return restaurant.deviceEvents
    .map((event) => {
      const kwhLoss = Math.round(event.impactKwh * monthConfig.activity);
      return {
        severity: event.severity,
        device: event.device,
        title: `${event.device} active after close`,
        message: `${event.device} still running after ${formatClock(event.hour)}`,
        cause: event.likelyCause,
        recommendation: event.recommendation,
        kwhLoss,
        monthlyLossRM: Math.round(event.monthlyLossRM * monthConfig.activity),
        carbonKg: Math.round(kwhLoss * emissionFactorTonsPerKwh * 1000),
        detectedAt: formatClock(event.hour)
      };
    })
    .sort((left, right) => right.kwhLoss - left.kwhLoss);
}

function enrichIncidents(restaurant, monthConfig) {
  return restaurant.teamIncidents.map((incident) => ({
    team: incident.team,
    shift: incident.shift,
    label: incident.label,
    count: Math.max(1, Math.round(incident.count * monthConfig.activity)),
    severity: incident.severity,
    nudge: incident.nudge
  }));
}

function enrichActivity(restaurant, monthConfig) {
  return restaurant.afterHoursActivity.map((row) => ({
    day: row.day,
    team: row.team,
    shift: row.shift,
    device: row.device,
    durationMinutes: Math.round(row.durationMinutes * monthConfig.activity),
    kwh: round(row.kwh * monthConfig.activity, 1)
  }));
}

function computeTeamScores(incidents, activity) {
  const teams = {};

  data.teamOrder.forEach((teamName) => {
    teams[teamName] = {
      team: teamName,
      shift: teamName === "Closing Team" ? "Closing" : teamName.includes("PM") ? "PM" : "AM",
      incidents: 0,
      highSeverity: 0,
      minutes: 0,
      kwh: 0
    };
  });

  incidents.forEach((incident) => {
    teams[incident.team].incidents += incident.count;
    if (incident.severity === "high") {
      teams[incident.team].highSeverity += 1;
    }
  });

  activity.forEach((row) => {
    teams[row.team].minutes += row.durationMinutes;
    teams[row.team].kwh += row.kwh;
  });

  return Object.values(teams)
    .map((team) => {
      const penalty = (team.incidents * 5) + (team.highSeverity * 3) + (team.minutes / 15) + (team.kwh * 1.5);
      const score = clamp(Math.round(100 - penalty), 52, 96);
      const points = Math.round((score * 10) + Math.max(0, 120 - team.minutes));
      const badge = score >= 86 ? "Top performer" : score >= 72 ? "Steady" : "Needs action";

      return {
        team: team.team,
        shift: team.shift,
        incidents: team.incidents,
        minutes: team.minutes,
        kwh: round(team.kwh, 1),
        score,
        points,
        badge
      };
    })
    .sort((left, right) => right.score - left.score);
}

function computeFoodForecast(restaurant, month, item, range) {
  const monthConfig = restaurant.monthFactors[month] || restaurant.monthFactors[data.months[0]];
  const menuProfile = restaurant.menuData[item];
  const series = menuProfile.salesHistory.map((value) => Math.round(value * (monthConfig.sales || 1)));
  const rangeLength = range === 7 ? 7 : 30;
  const selectedSeries = series.slice(-rangeLength);
  const last7 = series.slice(-7);
  const tomorrowPattern = series.filter((_, index) => index % 7 === series.length % 7);
  const predictedDemand = Math.round((average(last7) * 0.62) + (average(tomorrowPattern) * 0.38));
  const recommendedPrep = Math.max(1, predictedDemand - menuProfile.holdback);
  const wasteReduction = clamp(Math.round(((menuProfile.defaultPrep - recommendedPrep) / menuProfile.defaultPrep) * 100), 6, 28);
  const expectedWasteKg = round((menuProfile.defaultPrep - recommendedPrep) * menuProfile.wasteKgPerUnit, 1);
  const confidenceNote = variance(selectedSeries) <= 20
    ? "High confidence based on stable weekday demand."
    : "Medium confidence with some weekend demand swings.";
  const riskLevel = menuProfile.defaultPrep - predictedDemand >= 6
    ? "High waste risk"
    : menuProfile.defaultPrep - predictedDemand >= 3
      ? "Moderate waste risk"
      : "Low waste risk";

  return {
    item,
    series: selectedSeries,
    wasteSeries: selectedSeries.map((value) => round(Math.max(0.2, (menuProfile.defaultPrep - value) * menuProfile.wasteKgPerUnit), 1)),
    predictedDemand,
    recommendedPrep,
    defaultPrep: menuProfile.defaultPrep,
    wasteKgPerUnit: menuProfile.wasteKgPerUnit,
    wasteReduction,
    expectedWasteKg,
    confidenceNote,
    riskLevel,
    suggestedAction: menuProfile.suggestedAction
  };
}

function buildFoodRecommendation(restaurant, month, item) {
  const forecast = computeFoodForecast(getRestaurantById(restaurant.id), month, item, 30);
  return {
    category: "Food Waste",
    priority: forecast.riskLevel === "High waste risk" ? "High" : "Medium",
    title: forecast.suggestedAction,
    detail: `Recommended prep: ${forecast.recommendedPrep} units instead of ${forecast.defaultPrep}.`,
    savingsRM: Math.max(28, Math.round(forecast.wasteReduction * 2.6)),
    carbonKg: Math.max(18, Math.round(forecast.expectedWasteKg * 13)),
    impactLabel: `${formatPercent(forecast.wasteReduction)} lower waste risk`
  };
}

function buildRecommendations(profile) {
  const recommendations = [];
  const topAlert = profile.alerts[0];
  const biggestTeamIssue = [...profile.teamIncidents].sort((left, right) => right.count - left.count)[0];
  const forecastLead = buildFoodRecommendation(profile, profile.month, "Curry Puff");
  const totalAfterHoursKwh = profile.afterHoursActivity.reduce((sum, row) => sum + row.kwh, 0) || 1;
  const behaviorShare = biggestTeamIssue
    ? Math.max(
        10,
        Math.floor(
          (
            (
              profile.afterHoursActivity
                .filter((row) => row.team === biggestTeamIssue.team)
                .reduce((sum, row) => sum + row.kwh, 0) / totalAfterHoursKwh
            ) *
            100
          ) / 5
        ) * 5
      )
    : 0;

  if (topAlert) {
    recommendations.push({
      category: "Energy",
      priority: topAlert.severity === "critical" ? "High" : "Medium",
      title: topAlert.recommendation,
      detail: `${topAlert.message} is driving around ${topAlert.kwhLoss} excess kWh this month.`,
      savingsRM: topAlert.monthlyLossRM,
      carbonKg: topAlert.carbonKg,
      impactLabel: "Fastest cost win"
    });
  }

  if (biggestTeamIssue) {
    recommendations.push({
      category: "Staff Behavior",
      priority: biggestTeamIssue.count >= 3 ? "High" : "Medium",
      title: "Behavior Insight (AI Detected)",
      detail: `${biggestTeamIssue.team} shift is responsible for ${behaviorShare}% of after-hours energy waste.`,
      savingsRM: 62 + (biggestTeamIssue.count * 12),
      carbonKg: 44 + (biggestTeamIssue.count * 10),
      impactLabel: "Target closing behavior first"
    });
  }

  recommendations.push(forecastLead);

  return recommendations.sort((left, right) => right.savingsRM - left.savingsRM).slice(0, 3);
}

function getRestaurantProfile(restaurantId, month) {
  const restaurant = getRestaurantById(restaurantId);
  const monthConfig = restaurant.monthFactors[month] || restaurant.monthFactors[data.months[0]];
  const monthlyEnergy = Math.round(restaurant.baseEnergy * monthConfig.energy);
  const carbonEstimate = round(monthlyEnergy * emissionFactorTonsPerKwh, 2);
  const foodWaste = Math.round(restaurant.baseFoodWaste * monthConfig.waste);
  const potentialSavings = Math.round(restaurant.baseSavings * monthConfig.savings);
  const energySeries = scaleSeries(restaurant.energySeries, monthConfig.energy);
  const wasteSeries = scaleSeries(restaurant.wasteSeries, monthConfig.waste);
  const alerts = detectAfterHoursAlerts(restaurant, monthConfig);
  const teamIncidents = enrichIncidents(restaurant, monthConfig);
  const afterHoursActivity = enrichActivity(restaurant, monthConfig);
  const leaderboard = computeTeamScores(teamIncidents, afterHoursActivity);
  const repeatedTeams = teamIncidents.filter((incident) => incident.count >= 3).length;
  const previousMonth = restaurant.monthFactors["Mar 2026"];
  const wasteTrendReward = foodWaste < Math.round(restaurant.baseFoodWaste * previousMonth.waste) ? 7 : 0;
  const lowAlertBonus = alerts.length <= 1 ? 5 : 0;
  const energyPenalty = Math.max(0, Math.round((monthlyEnergy - restaurant.benchmarkEnergy) / 85));
  const wastePenalty = Math.max(0, Math.round((foodWaste - restaurant.targetWaste) / 1.8));
  const afterHoursPenalty = alerts.length * 8;
  const repeatedPenalty = repeatedTeams * 5;
  const completionReward = Math.round(restaurant.actionCompletion * 14);
  const greenScore = clamp(
    Math.round(100 - energyPenalty - wastePenalty - afterHoursPenalty - repeatedPenalty + completionReward + wasteTrendReward + lowAlertBonus),
    54,
    92
  );

  const profile = {
    id: restaurant.id,
    name: restaurant.name,
    location: restaurant.location,
    descriptor: restaurant.descriptor,
    month,
    closingHour: restaurant.closingHour,
    monthlyEnergy,
    carbonEstimate,
    foodWaste,
    potentialSavings,
    greenScore,
    actionCompletion: restaurant.actionCompletion,
    alerts,
    teamIncidents,
    afterHoursActivity,
    leaderboard,
    energySeries,
    wasteSeries,
    menuData: restaurant.menuData
  };

  profile.recommendations = buildRecommendations(profile);
  return profile;
}

function matchesShift(item, shift) {
  return shift === "All shifts" || item.shift === shift;
}

function getStaffInsights(restaurantId, month, shift) {
  const profile = getRestaurantProfile(restaurantId, month);
  const filteredIncidents = profile.teamIncidents.filter((incident) => matchesShift(incident, shift));
  const filteredActivity = profile.afterHoursActivity.filter((row) => matchesShift(row, shift));
  const filteredComparison = profile.leaderboard.filter((row) => matchesShift(row, shift));
  const nudges = filteredIncidents
    .slice()
    .sort((left, right) => right.count - left.count)
    .map((incident) => ({
      team: incident.team,
      text: incident.nudge,
      tone: incident.severity === "high" ? "alert" : "calm"
    }))
    .slice(0, 3);

  if (!nudges.length && filteredComparison[0]) {
    nudges.push({
      team: filteredComparison[0].team,
      text: `${filteredComparison[0].team} is the best-performing team this month.`,
      tone: "positive"
    });
  }

  return {
    profile,
    comparison: filteredComparison,
    incidents: filteredIncidents,
    activity: filteredActivity,
    nudges
  };
}

function getFoodForecast(restaurantId, item, month, range) {
  return computeFoodForecast(getRestaurantById(restaurantId), month, item, range);
}

function getUploadSummary(restaurantId, month, uploads) {
  const profile = getRestaurantProfile(restaurantId, month);
  const highPriority = profile.recommendations.filter((recommendation) => recommendation.priority === "High").length;
  const carbonReductionPct = Math.max(
    6,
    Math.round(
      (
        profile.recommendations.reduce((sum, recommendation) => sum + recommendation.carbonKg, 0) /
        (profile.carbonEstimate * 1000)
      ) * 100
    )
  );

  return {
    uploadedCount: uploads.length,
    alertsDetected: profile.alerts.length,
    highPriorityRecommendations: highPriority,
    predictedSavings: profile.potentialSavings,
    carbonReductionPct,
    quickSummary: `Detected ${profile.alerts.length} operational alerts and mapped ${highPriority} high-priority actions for ${profile.name}.`
  };
}

function buildManagerReport(restaurantId, month, uploads) {
  const profile = getRestaurantProfile(restaurantId, month);
  const summary = getUploadSummary(restaurantId, month, uploads);

  return [
    "EnergyLens F&B AI ESG Passport Report",
    "",
    `Restaurant: ${profile.name} - ${profile.location}`,
    `Reporting month: ${month}`,
    `Monthly energy: ${formatKwh(profile.monthlyEnergy)}`,
    `Estimated carbon: ${formatCarbon(profile.carbonEstimate)}`,
    `Predicted food waste: ${formatKg(profile.foodWaste)}`,
    `Potential savings: ${formatCurrency(profile.potentialSavings)} per month`,
    `ESG score: ${profile.greenScore}/100`,
    "",
    `Alerts detected: ${summary.alertsDetected}`,
    `High-priority recommendations: ${summary.highPriorityRecommendations}`,
    `Estimated CO2 reduction: ${summary.carbonReductionPct}%`,
    "",
    "Top actions:",
    profile.recommendations.map((recommendation, index) => `${index + 1}. ${recommendation.title} (${formatCurrency(recommendation.savingsRM)}, ${recommendation.carbonKg} kg CO2)`).join("\n"),
    "",
    "Uploaded files:",
    uploads.map((file) => `- ${file.kind}: ${file.name}`).join("\n")
  ].join("\n");
}

export {
  buildManagerReport,
  formatCarbon,
  formatClock,
  formatCurrency,
  formatKg,
  formatKwh,
  formatPercent,
  getFoodForecast,
  getRestaurantProfile,
  getStaffInsights,
  getUploadSummary
};
