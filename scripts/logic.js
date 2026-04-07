(function () {
  "use strict";

  var data = window.EnergyLensData;
  var emissionFactorTonsPerKwh = 0.00068;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function round(value, decimals) {
    var factor = Math.pow(10, decimals || 0);
    return Math.round(value * factor) / factor;
  }

  function scaleSeries(values, factor) {
    return values.map(function (value) {
      return Math.max(1, Math.round(value * factor));
    });
  }

  function getRestaurantById(restaurantId) {
    return data.restaurants.find(function (restaurant) {
      return restaurant.id === restaurantId;
    }) || data.restaurants[0];
  }

  function formatClock(decimalHour) {
    var totalMinutes = Math.round(decimalHour * 60);
    var hours24 = Math.floor(totalMinutes / 60);
    var minutes = totalMinutes % 60;
    var suffix = hours24 >= 12 ? "PM" : "AM";
    var hours12 = hours24 % 12 || 12;
    return hours12 + ":" + String(minutes).padStart(2, "0") + " " + suffix;
  }

  function formatKwh(value) {
    return value.toLocaleString("en-MY") + " kWh";
  }

  function formatCarbon(value) {
    return value.toFixed(2) + " tCO2";
  }

  function formatKg(value) {
    return value.toLocaleString("en-MY") + " kg";
  }

  function formatCurrency(value) {
    return "RM " + value.toLocaleString("en-MY");
  }

  function formatPercent(value) {
    return value.toFixed(0) + "%";
  }

  function average(values) {
    if (!values.length) {
      return 0;
    }

    return values.reduce(function (sum, value) {
      return sum + value;
    }, 0) / values.length;
  }

  function variance(values) {
    if (!values.length) {
      return 0;
    }

    var mean = average(values);
    return average(values.map(function (value) {
      return Math.pow(value - mean, 2);
    }));
  }

  function detectAfterHoursAlerts(restaurant, monthConfig) {
    return restaurant.deviceEvents
      .map(function (event) {
        var kwhLoss = Math.round(event.impactKwh * monthConfig.activity);
        return {
          severity: event.severity,
          device: event.device,
          title: event.device + " active after close",
          message: event.device + " still running after " + formatClock(event.hour),
          cause: event.likelyCause,
          recommendation: event.recommendation,
          kwhLoss: kwhLoss,
          monthlyLossRM: Math.round(event.monthlyLossRM * monthConfig.activity),
          carbonKg: Math.round(kwhLoss * emissionFactorTonsPerKwh * 1000),
          detectedAt: formatClock(event.hour)
        };
      })
      .sort(function (left, right) {
        return right.kwhLoss - left.kwhLoss;
      });
  }

  function enrichIncidents(restaurant, monthConfig) {
    return restaurant.teamIncidents.map(function (incident) {
      var adjustedCount = Math.max(1, Math.round(incident.count * monthConfig.activity));
      return {
        team: incident.team,
        shift: incident.shift,
        label: incident.label,
        count: adjustedCount,
        severity: incident.severity,
        nudge: incident.nudge
      };
    });
  }

  function enrichActivity(restaurant, monthConfig) {
    return restaurant.afterHoursActivity.map(function (row) {
      return {
        day: row.day,
        team: row.team,
        shift: row.shift,
        device: row.device,
        durationMinutes: Math.round(row.durationMinutes * monthConfig.activity),
        kwh: round(row.kwh * monthConfig.activity, 1)
      };
    });
  }

  function computeTeamScores(incidents, activity) {
    var teams = {};

    data.teamOrder.forEach(function (teamName) {
      teams[teamName] = {
        team: teamName,
        shift: teamName === "Closing Team" ? "Closing" : teamName.indexOf("PM") !== -1 ? "PM" : "AM",
        incidents: 0,
        highSeverity: 0,
        minutes: 0,
        kwh: 0,
        points: 0,
        score: 0,
        badge: ""
      };
    });

    incidents.forEach(function (incident) {
      teams[incident.team].incidents += incident.count;
      if (incident.severity === "high") {
        teams[incident.team].highSeverity += 1;
      }
    });

    activity.forEach(function (row) {
      teams[row.team].minutes += row.durationMinutes;
      teams[row.team].kwh += row.kwh;
    });

    return Object.values(teams)
      .map(function (team) {
        var penalty = (team.incidents * 5) + (team.highSeverity * 3) + (team.minutes / 15) + (team.kwh * 1.5);
        var score = clamp(Math.round(100 - penalty), 52, 96);
        var points = Math.round((score * 10) + Math.max(0, 120 - team.minutes));
        var badge = score >= 86 ? "Top performer" : score >= 72 ? "Steady" : "Needs action";

        return {
          team: team.team,
          shift: team.shift,
          incidents: team.incidents,
          minutes: team.minutes,
          kwh: round(team.kwh, 1),
          score: score,
          points: points,
          badge: badge
        };
      })
      .sort(function (left, right) {
        return right.score - left.score;
      });
  }

  function computeFoodForecast(restaurant, month, item, range) {
    var monthConfig = restaurant.monthFactors[month] || restaurant.monthFactors[data.months[0]];
    var menuProfile = restaurant.menuData[item];
    var series = menuProfile.salesHistory.map(function (value) {
      return Math.round(value * (monthConfig.sales || 1));
    });
    var rangeLength = range === 7 ? 7 : 30;
    var selectedSeries = series.slice(-rangeLength);
    var last7 = series.slice(-7);
    var tomorrowPattern = series.filter(function (_, index) {
      return index % 7 === (series.length % 7);
    });
    var predictedDemand = Math.round((average(last7) * 0.62) + (average(tomorrowPattern) * 0.38));
    var recommendedPrep = Math.max(1, predictedDemand - menuProfile.holdback);
    var wasteReduction = clamp(Math.round(((menuProfile.defaultPrep - recommendedPrep) / menuProfile.defaultPrep) * 100), 6, 28);
    var expectedWasteKg = round((menuProfile.defaultPrep - recommendedPrep) * menuProfile.wasteKgPerUnit, 1);
    var confidenceScore = variance(selectedSeries) <= 20 ? "High confidence based on stable weekday demand." : "Medium confidence with some weekend demand swings.";
    var riskLevel = menuProfile.defaultPrep - predictedDemand >= 6 ? "High waste risk" : menuProfile.defaultPrep - predictedDemand >= 3 ? "Moderate waste risk" : "Low waste risk";

    return {
      item: item,
      series: selectedSeries,
      predictedDemand: predictedDemand,
      recommendedPrep: recommendedPrep,
      defaultPrep: menuProfile.defaultPrep,
      wasteReduction: wasteReduction,
      expectedWasteKg: expectedWasteKg,
      confidenceNote: confidenceScore,
      riskLevel: riskLevel,
      suggestedAction: menuProfile.suggestedAction
    };
  }

  function buildFoodRecommendation(restaurant, month, item) {
    var forecast = computeFoodForecast(getRestaurantById(restaurant.id), month, item, 30);
    return {
      category: "Food Waste",
      priority: forecast.riskLevel === "High waste risk" ? "High" : "Medium",
      title: forecast.suggestedAction,
      detail: "Recommended prep: " + forecast.recommendedPrep + " units instead of " + forecast.defaultPrep + ".",
      savingsRM: Math.max(28, Math.round(forecast.wasteReduction * 2.6)),
      carbonKg: Math.max(18, Math.round(forecast.expectedWasteKg * 13)),
      impactLabel: formatPercent(forecast.wasteReduction) + " lower waste risk"
    };
  }

  function buildRecommendations(profile) {
    var recommendations = [];
    var topAlert = profile.alerts[0];
    var biggestTeamIssue = profile.teamIncidents.slice().sort(function (left, right) {
      return right.count - left.count;
    })[0];
    var forecastLead = buildFoodRecommendation(profile, profile.month, "Curry Puff");
    var totalAfterHoursKwh = profile.afterHoursActivity.reduce(function (sum, row) {
      return sum + row.kwh;
    }, 0) || 1;
    var behaviorShare = biggestTeamIssue
      ? Math.max(10, Math.floor(((profile.afterHoursActivity
        .filter(function (row) {
          return row.team === biggestTeamIssue.team;
        })
        .reduce(function (sum, row) {
          return sum + row.kwh;
        }, 0) / totalAfterHoursKwh) * 100) / 5) * 5)
      : 0;

    if (topAlert) {
      recommendations.push({
        category: "Energy",
        priority: topAlert.severity === "critical" ? "High" : "Medium",
        title: topAlert.recommendation,
        detail: topAlert.message + " is driving around " + topAlert.kwhLoss + " excess kWh this month.",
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
        detail: biggestTeamIssue.team + " shift is responsible for " + behaviorShare + "% of after-hours energy waste.",
        savingsRM: 62 + (biggestTeamIssue.count * 12),
        carbonKg: 44 + (biggestTeamIssue.count * 10),
        impactLabel: "Target closing behavior first"
      });
    }

    recommendations.push(forecastLead);

    return recommendations.sort(function (left, right) {
      return right.savingsRM - left.savingsRM;
    }).slice(0, 3);
  }

  function getRestaurantProfile(restaurantId, month) {
    var restaurant = getRestaurantById(restaurantId);
    var monthConfig = restaurant.monthFactors[month] || restaurant.monthFactors[data.months[0]];
    var monthlyEnergy = Math.round(restaurant.baseEnergy * monthConfig.energy);
    var carbonEstimate = round(monthlyEnergy * emissionFactorTonsPerKwh, 2);
    var foodWaste = Math.round(restaurant.baseFoodWaste * monthConfig.waste);
    var potentialSavings = Math.round(restaurant.baseSavings * monthConfig.savings);
    var energySeries = scaleSeries(restaurant.energySeries, monthConfig.energy);
    var wasteSeries = scaleSeries(restaurant.wasteSeries, monthConfig.waste);
    var alerts = detectAfterHoursAlerts(restaurant, monthConfig);
    var teamIncidents = enrichIncidents(restaurant, monthConfig);
    var afterHoursActivity = enrichActivity(restaurant, monthConfig);
    var leaderboard = computeTeamScores(teamIncidents, afterHoursActivity);
    var repeatedTeams = teamIncidents.filter(function (incident) {
      return incident.count >= 3;
    }).length;
    var previousMonth = restaurant.monthFactors["Mar 2026"];
    var wasteTrendReward = foodWaste < Math.round(restaurant.baseFoodWaste * previousMonth.waste) ? 7 : 0;
    var lowAlertBonus = alerts.length <= 1 ? 5 : 0;
    var energyPenalty = Math.max(0, Math.round((monthlyEnergy - restaurant.benchmarkEnergy) / 85));
    var wastePenalty = Math.max(0, Math.round((foodWaste - restaurant.targetWaste) / 1.8));
    var afterHoursPenalty = alerts.length * 8;
    var repeatedPenalty = repeatedTeams * 5;
    var completionReward = Math.round(restaurant.actionCompletion * 14);
    var greenScore = clamp(
      Math.round(100 - energyPenalty - wastePenalty - afterHoursPenalty - repeatedPenalty + completionReward + wasteTrendReward + lowAlertBonus),
      54,
      92
    );
    var profile = {
      id: restaurant.id,
      name: restaurant.name,
      location: restaurant.location,
      descriptor: restaurant.descriptor,
      month: month,
      closingHour: restaurant.closingHour,
      monthlyEnergy: monthlyEnergy,
      carbonEstimate: carbonEstimate,
      foodWaste: foodWaste,
      potentialSavings: potentialSavings,
      greenScore: greenScore,
      actionCompletion: restaurant.actionCompletion,
      alerts: alerts,
      teamIncidents: teamIncidents,
      afterHoursActivity: afterHoursActivity,
      leaderboard: leaderboard,
      energySeries: energySeries,
      wasteSeries: wasteSeries,
      menuData: restaurant.menuData
    };

    profile.recommendations = buildRecommendations(profile);
    return profile;
  }

  function matchesShift(item, shift) {
    return shift === "All shifts" || item.shift === shift;
  }

  function getStaffInsights(restaurantId, month, shift) {
    var profile = getRestaurantProfile(restaurantId, month);
    var filteredIncidents = profile.teamIncidents.filter(function (incident) {
      return matchesShift(incident, shift);
    });
    var filteredActivity = profile.afterHoursActivity.filter(function (row) {
      return matchesShift(row, shift);
    });
    var filteredComparison = profile.leaderboard.filter(function (row) {
      return matchesShift(row, shift);
    });
    var nudges = filteredIncidents
      .slice()
      .sort(function (left, right) {
        return right.count - left.count;
      })
      .map(function (incident) {
        return {
          team: incident.team,
          text: incident.nudge,
          tone: incident.severity === "high" ? "alert" : "calm"
        };
      })
      .slice(0, 3);

    if (!nudges.length && filteredComparison[0]) {
      nudges.push({
        team: filteredComparison[0].team,
        text: filteredComparison[0].team + " is the best-performing team this month.",
        tone: "positive"
      });
    }

    return {
      profile: profile,
      comparison: filteredComparison,
      incidents: filteredIncidents,
      activity: filteredActivity,
      nudges: nudges
    };
  }

  function getFoodForecast(restaurantId, item, month, range) {
    return computeFoodForecast(getRestaurantById(restaurantId), month, item, range);
  }

  function getUploadSummary(restaurantId, month, uploads) {
    var profile = getRestaurantProfile(restaurantId, month);
    var highPriority = profile.recommendations.filter(function (recommendation) {
      return recommendation.priority === "High";
    }).length;
    var carbonReductionPct = Math.max(
      6,
      Math.round(
        (profile.recommendations.reduce(function (sum, recommendation) {
          return sum + recommendation.carbonKg;
        }, 0) / (profile.carbonEstimate * 1000)) * 100
      )
    );

    return {
      uploadedCount: uploads.length,
      alertsDetected: profile.alerts.length,
      highPriorityRecommendations: highPriority,
      predictedSavings: profile.potentialSavings,
      carbonReductionPct: carbonReductionPct,
      quickSummary: "Detected " + profile.alerts.length + " operational alerts and mapped " + highPriority + " high-priority actions for " + profile.name + "."
    };
  }

  function buildManagerReport(restaurantId, month, uploads) {
    var profile = getRestaurantProfile(restaurantId, month);
    var summary = getUploadSummary(restaurantId, month, uploads);

    return [
      "EnergyLens F&B AI Manager Report",
      "",
      "Restaurant: " + profile.name + " - " + profile.location,
      "Reporting month: " + month,
      "Monthly energy: " + formatKwh(profile.monthlyEnergy),
      "Estimated carbon: " + formatCarbon(profile.carbonEstimate),
      "Predicted food waste: " + formatKg(profile.foodWaste),
      "Potential savings: " + formatCurrency(profile.potentialSavings) + " per month",
      "Green score: " + profile.greenScore + "/100",
      "",
      "Alerts detected: " + summary.alertsDetected,
      "High-priority recommendations: " + summary.highPriorityRecommendations,
      "Estimated CO2 reduction: " + summary.carbonReductionPct + "%",
      "",
      "Top actions:",
      profile.recommendations.map(function (recommendation, index) {
        return (index + 1) + ". " + recommendation.title + " (" + formatCurrency(recommendation.savingsRM) + ", " + recommendation.carbonKg + " kg CO2)";
      }).join("\n"),
      "",
      "Uploaded files:",
      uploads.map(function (file) {
        return "- " + file.kind + ": " + file.name;
      }).join("\n")
    ].join("\n");
  }

  window.EnergyLensLogic = {
    getRestaurantProfile: getRestaurantProfile,
    getStaffInsights: getStaffInsights,
    getFoodForecast: getFoodForecast,
    getUploadSummary: getUploadSummary,
    buildManagerReport: buildManagerReport,
    formatClock: formatClock,
    formatKwh: formatKwh,
    formatCarbon: formatCarbon,
    formatKg: formatKg,
    formatCurrency: formatCurrency,
    formatPercent: formatPercent
  };
}());
