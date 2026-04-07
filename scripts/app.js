(function () {
  "use strict";

  var data = window.EnergyLensData;
  var logic = window.EnergyLensLogic;
  var root = document.getElementById("app");
  var page = document.body.getAttribute("data-page") || "dashboard";
  var storageKey = "energylens-prototype-state";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function defaultUploadsState() {
    var uploads = {};

    data.restaurants.forEach(function (restaurant) {
      uploads[restaurant.id] = clone(data.defaultUploads[restaurant.id] || []);
    });

    return uploads;
  }

  function loadState() {
    var fallback = {
      restaurantId: data.restaurants[0].id,
      month: data.months[0],
      shift: "All shifts",
      item: data.menuItems[0],
      range: 30,
      theme: "light",
      selectedApplianceId: null,
      showSimulation: false,
      uploads: defaultUploadsState()
    };

    try {
      var stored = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return {
        restaurantId: stored.restaurantId || fallback.restaurantId,
        month: data.months.indexOf(stored.month) !== -1 ? stored.month : fallback.month,
        shift: stored.shift || fallback.shift,
        item: data.menuItems.indexOf(stored.item) !== -1 ? stored.item : fallback.item,
        range: stored.range === 7 ? 7 : 30,
        theme: stored.theme === "dark" ? "dark" : "light",
        selectedApplianceId: stored.selectedApplianceId || null,
        showSimulation: stored.showSimulation === true,
        uploads: Object.assign(fallback.uploads, stored.uploads || {})
      };
    } catch (error) {
      return fallback;
    }
  }

  var state = loadState();

  function saveState() {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function applyTheme() {
    if (document.body && document.body.setAttribute) {
      document.body.setAttribute("data-theme", state.theme);
    }
  }

  function getUploadsForRestaurant(restaurantId) {
    if (!state.uploads[restaurantId]) {
      state.uploads[restaurantId] = [];
    }

    return state.uploads[restaurantId];
  }

  function pageMeta(profile) {
    var map = {
      dashboard: {
        title: "Restaurant Sustainability Dashboard",
        description: "Monitor energy, carbon, food waste, and the actions that matter most for the month.",
        pills: ["Monitor", "Analyze", "Act", "Engage"]
      },
      staff: {
        title: "Staff Behavior Insights",
        description: "See which shifts are creating repeated waste patterns and where targeted nudges can help.",
        pills: ["Team score", "Shift comparison", "After-hours activity"]
      },
      food: {
        title: "Food Waste Prediction",
        description: "Use recent sales trends to forecast demand and tighten prep before waste happens.",
        pills: ["Demand forecast", "Prep guidance", "Waste reduction"]
      },
      uploads: {
        title: "Upload & Reports",
        description: "Simulate the manager workflow from data upload to a quick sustainability summary.",
        pills: ["Utility bill", "Sales CSV", "Export report"]
      }
    };

    return map[page] || map.dashboard;
  }

  function themeToggleLabel() {
    return state.theme === "dark" ? "Light mode" : "Dark mode";
  }

  function metricGlyph(tone) {
    var glyphs = {
      energy: "kWh",
      carbon: "CO2",
      waste: "Waste",
      savings: "RM",
      score: "AI",
      mini: "AI"
    };

    return glyphs[tone] || "AI";
  }

  function formatCarbonValue(tons) {
    return tons.toFixed(2) + " tCO<sub>2</sub>";
  }

  function treeEquivalent(carbonKg) {
    return Math.max(1, Math.round(carbonKg / 22));
  }

  function formatCarbonImpact(carbonKg) {
    return "&#127793; " + carbonKg + " kg CO<sub>2</sub> (approx planting " + treeEquivalent(carbonKg) + " trees)";
  }

  function compactCause(cause) {
    if (!cause) {
      return "Manual shutdown missed";
    }

    if (cause.toLowerCase().indexOf("manual shutdown") !== -1) {
      return "Manual shutdown missed";
    }

    return cause.replace("during closing walkthrough", "").replace(/\s+/g, " ").trim();
  }

  function compactFix(recommendation) {
    if (!recommendation) {
      return "Schedule auto shutoff";
    }

    if (recommendation.toLowerCase().indexOf("shutoff") !== -1 || recommendation.toLowerCase().indexOf("shut off") !== -1) {
      return "Schedule auto shutoff";
    }

    return recommendation;
  }

  function dashboardScenario(profile) {
    var biggestTeamIssue = profile.teamIncidents.slice().sort(function (left, right) {
      return right.count - left.count;
    })[0];
    var totalAfterHoursKwh = profile.afterHoursActivity.reduce(function (sum, row) {
      return sum + row.kwh;
    }, 0) || 1;
    var teamAfterHoursKwh = biggestTeamIssue
      ? profile.afterHoursActivity
        .filter(function (row) {
          return row.team === biggestTeamIssue.team;
        })
        .reduce(function (sum, row) {
          return sum + row.kwh;
        }, 0)
      : 0;
    var behaviorShare = Math.max(10, Math.floor(((teamAfterHoursKwh / totalAfterHoursKwh) * 100) / 5) * 5);
    var topAlert = profile.alerts[0] || null;

    return {
      topAlert: topAlert,
      currentGreenScore: Math.max(54, profile.greenScore - 12),
      projectedGreenScore: profile.greenScore,
      simulatedSavings: Math.round(profile.potentialSavings * 0.91),
      simulatedCarbonKg: Math.max(18, Math.round(profile.carbonEstimate * 1000 * 0.0705)),
      aiInsightCopy: "This month, most energy waste comes from after-hours AC usage and closing shift behavior. Food waste is driven by over-preparation of pastry items.",
      behaviorTitle: "&#128104;&#8205;&#127859; Behavior Insight (AI Detected)",
      behaviorText: (biggestTeamIssue ? biggestTeamIssue.team : "Kitchen PM") + " shift is responsible for " + behaviorShare + "% of after-hours energy waste",
      explainabilityText: "Based on repeated after-hours usage in 4 of the last 7 days",
      foodWasteDriver: "Pastry over-preparation is the main waste driver",
      topIssueProblem: topAlert && topAlert.device.toLowerCase().indexOf("ac") !== -1 ? "AC running after closing" : topAlert ? topAlert.device + " running after closing" : "After-hours waste detected",
      topIssueCause: compactCause(topAlert ? topAlert.cause : ""),
      topIssueFix: compactFix(topAlert ? topAlert.recommendation : ""),
      topIssueImpact: topAlert ? logic.formatCurrency(topAlert.monthlyLossRM) + " + " + topAlert.carbonKg + " kg CO<sub>2</sub>" : logic.formatCurrency(0) + " + 0 kg CO<sub>2</sub>"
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

  var kitchenLayoutPresets = {
    "kopi-satu": {
      zones: [
        { label: "Prep Line", x: 0.5, y: 12, w: 34, h: 28 },
        { label: "Hot Line", x: 39, y: 12, w: 28, h: 30 },
        { label: "Front Dining", x: 66, y: 10, w: 26, h: 22 },
        { label: "Cold Storage", x: 62, y: 58, w: 30, h: 24 },
        { label: "Wash Station", x: 8, y: 62, w: 26, h: 20 }
      ],
      appliances: [
        {
          id: "dining-ac",
          device: "Dining area AC",
          label: "Dining AC",
          shortLabel: "AC",
          zone: "Front Dining",
          x: 73,
          y: 14,
          w: 16,
          h: 11,
          liveLoadKw: 6.4,
          baselineLoadKw: 2.1,
          owner: "Closing Team",
          lastChecked: "10:35 PM",
          usageNote: "Cooling loop still active after the last table left.",
          aiReasoning: [
            "Occupancy dropped to zero but compressor cycling continued for 42 minutes.",
            "Thermostat setpoint did not move into the closing-time setback profile.",
            "This pattern repeats most often on late-closing weekdays."
          ]
        },
        {
          id: "kitchen-lights",
          device: "Kitchen lights",
          label: "Kitchen Lights",
          shortLabel: "Lights",
          zone: "Hot Line",
          x: 47,
          y: 16,
          w: 15,
          h: 10,
          liveLoadKw: 2.8,
          baselineLoadKw: 0.8,
          owner: "Kitchen PM",
          lastChecked: "10:43 PM",
          usageNote: "Task lighting remained on during final clean-down.",
          aiReasoning: [
            "Lighting stayed above shutdown baseline after fryer usage ended.",
            "The close checklist was likely finished without a final lighting sweep.",
            "Power draw suggests two task-light circuits were still live."
          ]
        },
        {
          id: "stockroom-chiller",
          device: "Stockroom chiller fan",
          label: "Stockroom Chiller",
          shortLabel: "Chiller",
          zone: "Cold Storage",
          x: 69,
          y: 65,
          w: 18,
          h: 12,
          liveLoadKw: 2.2,
          baselineLoadKw: 1.3,
          owner: "Closing Team",
          lastChecked: "10:54 PM",
          usageNote: "Fan recovery load stayed elevated after a door-open event.",
          aiReasoning: [
            "Cooling recovery remained above baseline longer than the normal door-open window.",
            "The temperature recovery curve suggests a door or seal was left open briefly.",
            "The anomaly is moderate, but it still adds avoidable overnight load."
          ]
        },
        {
          id: "prep-fridge",
          device: "Prep fridge",
          label: "Prep Fridge",
          shortLabel: "Fridge",
          zone: "Prep Line",
          x: 10.5,
          y: 17,
          w: 16,
          h: 13,
          liveLoadKw: 1.7,
          baselineLoadKw: 1.8,
          owner: "Kitchen AM",
          lastChecked: "10:20 PM",
          usageNote: "Operating within expected cooling range.",
          aiReasoning: [
            "No abnormal runtime was detected during the latest monitoring window.",
            "Temperature recovery stayed aligned with the normal evening profile."
          ]
        },
        {
          id: "fryer-bank",
          device: "Fryer bank",
          label: "Fryer Bank",
          shortLabel: "Fryer",
          zone: "Hot Line",
          x: 46,
          y: 31,
          w: 16,
          h: 12,
          liveLoadKw: 1.2,
          baselineLoadKw: 1,
          owner: "Kitchen PM",
          lastChecked: "10:18 PM",
          usageNote: "Standby draw is within expected shutdown range.",
          aiReasoning: [
            "Residual heat draw is normal and falls inside the standard cool-down envelope.",
            "No repeated after-hours pattern was triggered for this appliance today."
          ]
        },
        {
          id: "dishwasher",
          device: "Dishwasher",
          label: "Dishwasher",
          shortLabel: "Wash",
          zone: "Wash Station",
          x: 14,
          y: 66,
          w: 16,
          h: 12,
          liveLoadKw: 0.9,
          baselineLoadKw: 0.8,
          owner: "Closing Team",
          lastChecked: "10:12 PM",
          usageNote: "Normal end-of-shift drying cycle.",
          aiReasoning: [
            "The remaining load matches the standard drying and drain-down cycle.",
            "No action needed unless runtime extends past the next 10 minutes."
          ]
        }
      ]
    },
    "aneka-retail": {
      zones: [
        { label: "Hot Prep", x: 8, y: 12, w: 34, h: 26 },
        { label: "Retail Display", x: 66, y: 10, w: 26, h: 24 },
        { label: "Back-of-house", x: 42, y: 16, w: 22, h: 22 },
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
    },
    "dapur-rasa": {
      zones: [
        { label: "Hot Kitchen", x: 10, y: 14, w: 34, h: 24 },
        { label: "Front Counter", x: 66, y: 12, w: 24, h: 22 },
        { label: "Cold Prep", x: 46, y: 16, w: 18, h: 18 },
        { label: "Storage", x: 62, y: 58, w: 28, h: 22 },
        { label: "Wash", x: 12, y: 62, w: 24, h: 18 }
      ],
      appliances: [
        {
          id: "kitchen-lights",
          device: "Kitchen lights",
          label: "Kitchen Lights",
          shortLabel: "Lights",
          zone: "Hot Kitchen",
          x: 18,
          y: 16,
          w: 16,
          h: 11,
          liveLoadKw: 2.1,
          baselineLoadKw: 0.8,
          owner: "Closing Team",
          lastChecked: "9:44 PM",
          usageNote: "Back prep lights remained on after the clean-down ended.",
          aiReasoning: [
            "Lighting draw persisted after the final prep station was cleared.",
            "The issue is limited but still worth correcting for consistency."
          ]
        },
        {
          id: "dining-ac",
          device: "Dining area AC",
          label: "Dining AC",
          shortLabel: "AC",
          zone: "Front Counter",
          x: 72,
          y: 16,
          w: 16,
          h: 11,
          liveLoadKw: 2.6,
          baselineLoadKw: 1.8,
          owner: "Closing Team",
          lastChecked: "9:37 PM",
          usageNote: "Cooling remained on for late takeaway pickups.",
          aiReasoning: [
            "HVAC stayed mildly above the closing baseline for the late pickup window.",
            "Lowering the setpoint earlier would likely remove this excess load."
          ]
        },
        {
          id: "broth-warmer",
          device: "Broth warmer",
          label: "Broth Warmer",
          shortLabel: "Warm",
          zone: "Hot Kitchen",
          x: 20,
          y: 30,
          w: 15,
          h: 11,
          liveLoadKw: 1,
          baselineLoadKw: 0.9,
          owner: "Kitchen PM",
          lastChecked: "9:20 PM",
          usageNote: "Stable cool-down behavior.",
          aiReasoning: [
            "Residual heat draw is inside the expected cool-down band."
          ]
        },
        {
          id: "prep-cooler",
          device: "Prep cooler",
          label: "Prep Cooler",
          shortLabel: "Cooler",
          zone: "Cold Prep",
          x: 48,
          y: 19,
          w: 15,
          h: 12,
          liveLoadKw: 1.5,
          baselineLoadKw: 1.5,
          owner: "Kitchen AM",
          lastChecked: "9:18 PM",
          usageNote: "Cold hold is stable and within expected bounds.",
          aiReasoning: [
            "Temperature stability and compressor duty cycle look normal."
          ]
        }
      ]
    }
  };

  function layoutAppliancesInZones(appliances, zones) {
    var layoutById = {};

    zones.forEach(function (zone) {
      var zoneAppliances = appliances
        .filter(function (appliance) {
          return appliance.zone === zone.label;
        })
        .slice()
        .sort(function (left, right) {
          if (left.y !== right.y) {
            return left.y - right.y;
          }

          return left.x - right.x;
        });

      if (!zoneAppliances.length) {
        return;
      }

      var paddingX = 2.4;
      var paddingBottom = 2.4;
      var labelBand = 6.4;
      var contentX = zone.x + paddingX;
      var contentY = zone.y + labelBand;
      var contentW = Math.max(6, zone.w - (paddingX * 2));
      var contentH = Math.max(6, zone.h - labelBand - paddingBottom);

      if (zoneAppliances.length === 1) {
        var single = zoneAppliances[0];
        layoutById[single.id] = {
          x: contentX + ((contentW - single.w) / 2),
          y: contentY + ((contentH - single.h) / 2)
        };
        return;
      }

      var rows = zoneAppliances.length === 2 ? 2 : Math.ceil(zoneAppliances.length / 2);
      var gapY = rows === 1 ? 0 : Math.min(3, Math.max(1.6, contentH * 0.08));
      var totalHeight = zoneAppliances.reduce(function (sum, appliance) {
        return sum + appliance.h;
      }, 0) + ((zoneAppliances.length - 1) * gapY);
      var currentY = contentY + Math.max(0.5, (contentH - totalHeight) / 2);

      zoneAppliances.forEach(function (appliance) {
        layoutById[appliance.id] = {
          x: contentX + ((contentW - appliance.w) / 2),
          y: currentY
        };
        currentY += appliance.h + gapY;
      });
    });

    return appliances.map(function (appliance) {
      var positioned = layoutById[appliance.id];

      if (!positioned) {
        return appliance;
      }

      return Object.assign({}, appliance, positioned);
    });
  }

  function getKitchenLayoutData(profile) {
    var preset = kitchenLayoutPresets[profile.id] || kitchenLayoutPresets["kopi-satu"];
    var appliances = preset.appliances.map(function (appliance) {
      var alert = profile.alerts.find(function (item) {
        return item.device === appliance.device;
      });
      var isHigh = alert && (alert.severity === "critical" || alert.severity === "high");
      var priority = isHigh ? "high" : alert ? "medium" : "normal";

      return {
        id: appliance.id,
        label: appliance.label,
        shortLabel: appliance.shortLabel,
        zone: appliance.zone,
        x: appliance.x,
        y: appliance.y,
        w: appliance.w,
        h: appliance.h,
        priority: priority,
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
        summary: alert ? alert.message : appliance.label + " is within the expected operating range.",
        weeklyIncidents: alert ? (alert.weeklyIncidents || (priority === "high" ? 4 : 2)) : 0,
        aiReasoning: alert
          ? [
            "AI flagged this device because live draw stayed above baseline after closing.",
            appliance.aiReasoning[0],
            "Recommended next step: " + alert.recommendation + "."
          ].concat(appliance.aiReasoning.slice(1))
          : appliance.aiReasoning
      };
    });

    appliances = layoutAppliancesInZones(appliances, preset.zones);

    return {
      zones: preset.zones,
      appliances: appliances
    };
  }

  function getSelectedAppliance(layoutData) {
    var selected = layoutData.appliances.find(function (appliance) {
      return appliance.id === state.selectedApplianceId;
    });

    if (selected) {
      return selected;
    }

    return layoutData.appliances.find(function (appliance) {
      return appliance.priority === "high";
    }) || layoutData.appliances[0];
  }

  function createSidebar(profile) {
    var links = [
      { id: "dashboard", label: "Main Dashboard", href: "index.html", icon: "01" },
      { id: "staff", label: "Staff Insights", href: "staff-insights.html", icon: "02" },
      { id: "food", label: "Food Waste", href: "food-waste.html", icon: "03" },
      { id: "uploads", label: "Upload / Reports", href: "upload-reports.html", icon: "04" }
    ];

    return [
      '<aside class="sidebar reference-sidebar">',
      '  <div class="sidebar-brand-card">',
      '    <div class="brand-mark">EL</div>',
      '    <div class="sidebar-brand-copy">',
      '      <strong>EnergyLens F&amp;B AI</strong>',
      '      <span>Restaurant Sustainability Control</span>',
      "    </div>",
      "  </div>",
      '  <label class="sidebar-search">',
      '    <span class="search-icon">o</span>',
      '    <input type="text" placeholder="Search..." aria-label="Sidebar search">',
      "  </label>",
      '  <nav class="sidebar-group">',
      links.map(function (link) {
        return [
          '<a class="nav-link' + (page === link.id ? " active" : "") + '" href="' + link.href + '">',
          '  <span class="nav-index">' + link.icon + "</span>",
          '  <span class="nav-label">' + link.label + "</span>",
          "</a>"
        ].join("");
      }).join(""),
      "  </nav>",
      "</aside>"
    ].join("");
  }

  function createPageTabs(profile) {
    var tabs = [
      { label: "Overview", href: "index.html", active: page === "dashboard" },
      { label: "Staff Insights", href: "staff-insights.html", active: page === "staff" },
      { label: "Food Waste", href: "food-waste.html", active: page === "food" },
      { label: "Reports", href: "upload-reports.html", active: page === "uploads" }
    ];

    return [
      '<nav class="page-tabs">',
      tabs.map(function (tab) {
        return '<a class="page-tab' + (tab.active ? " active" : "") + '" href="' + tab.href + '">' + tab.label + "</a>";
      }).join(""),
      "</nav>"
    ].join("");
  }

  function createTopbar(profile) {
    var meta = pageMeta(profile);
    var heroTitle = page === "dashboard" ? profile.name : meta.title;
    var heroSubtitle = page === "dashboard" ? profile.location + " / " + profile.descriptor : meta.description;
    var snapshot = page === "dashboard" ? dashboardScenario(profile) : null;
    var greenScoreValue = snapshot ? snapshot.currentGreenScore : profile.greenScore;

    return [
      '<header class="app-header">',
      '  <label class="global-search">',
      '    <span class="search-icon large">o</span>',
      '    <input type="text" placeholder="Search something..." aria-label="Global search">',
      "  </label>",
      '  <div class="header-tools">',
      '    <button class="theme-toggle compact-toggle" id="theme-toggle" type="button">' + themeToggleLabel() + "</button>",
      "  </div>",
      "</header>",
      '<section class="page-hero-card">',
      '  <div class="page-hero-main">',
      '    <div class="hero-logo">EL</div>',
      '    <div class="hero-copy">',
      '      <h2>' + heroTitle + "</h2>",
      '      <p class="muted-copy">' + heroSubtitle + "</p>",
      "    </div>",
      "  </div>",
      '  <div class="page-hero-meta">',
      '    <div class="hero-meta-item"><span>Status</span><strong class="hero-status">Active</strong></div>',
      '    <label class="hero-select">',
      '      <span>Restaurant</span>',
      '      <select id="restaurant-select">',
      data.restaurants.map(function (restaurant) {
        return '<option value="' + restaurant.id + '"' + (state.restaurantId === restaurant.id ? " selected" : "") + ">" + restaurant.name + "</option>";
      }).join(""),
      "      </select>",
      "    </label>",
      '    <label class="hero-select">',
      '      <span>Month</span>',
      '      <select id="month-select">',
      data.months.map(function (month) {
        return '<option value="' + month + '"' + (state.month === month ? " selected" : "") + ">" + month + "</option>";
      }).join(""),
      "      </select>",
      "    </label>",
      '    <div class="hero-meta-item"><span>Close</span><strong>' + logic.formatClock(profile.closingHour) + "</strong></div>",
      '    <div class="hero-meta-item"><span>Green score</span><strong>' + greenScoreValue + "/100</strong></div>",
      "  </div>",
      "</section>",
      createPageTabs(profile)
    ].join("");
  }

  function metricCard(label, value, note, tone, extraClass) {
    return [
      '<article class="metric-card' + (tone ? " " + tone : "") + (extraClass ? " " + extraClass : "") + '">',
      '  <div class="metric-top">',
      '    <p class="metric-label">' + label + "</p>",
      '    <span class="metric-glyph">' + metricGlyph(tone) + "</span>",
      "  </div>",
      '  <h3 class="metric-value">' + value + "</h3>",
      '  <p class="metric-note">' + note + "</p>",
      "</article>"
    ].join("");
  }

  function card(title, body, subtitle, extraClass) {
    return [
      '<section class="card' + (extraClass ? " " + extraClass : "") + '">',
      '  <div class="card-head">',
      '    <div>',
      '      <p class="section-kicker">' + (subtitle || "Live view") + "</p>",
      '      <h3>' + title + "</h3>",
      "    </div>",
      "  </div>",
      body,
      "</section>"
    ].join("");
  }

  function alertHero(profile) {
    var snapshot = dashboardScenario(profile);
    var topAlert = snapshot.topAlert;
    if (!topAlert) {
      return "";
    }

    return [
      '<section class="alert-hero">',
      '  <div class="alert-hero-main">',
      '    <div class="alert-hero-meta">',
      '      <span class="alert-badge">&#128680; High Priority Issue</span>',
      '      <span class="category-pill alert-pill">AI Detected</span>',
      "    </div>",
      '    <h3 class="alert-hero-title">' + snapshot.topIssueProblem + "</h3>",
      '    <div class="issue-flow-grid">',
      '      <div class="issue-step-card">',
      '        <span>Problem</span>',
      '        <strong>' + snapshot.topIssueProblem + '</strong>',
      "      </div>",
      '      <div class="issue-step-card">',
      '        <span>Impact</span>',
      '        <strong>' + snapshot.topIssueImpact + '</strong>',
      "      </div>",
      '      <div class="issue-step-card">',
      '        <span>Action</span>',
      '        <strong>' + snapshot.topIssueFix + '</strong>',
      "      </div>",
      "    </div>",
      '    <div class="alert-hero-actions">',
      '      <span class="hero-action-label">Cause</span>',
      '      <strong>' + snapshot.topIssueCause + '</strong>',
      "    </div>",
      '    <div class="explainability-note">',
      '      <span class="hero-action-label">Why AI Suggests This</span>',
      '      <p class="muted-copy">' + snapshot.explainabilityText + '</p>',
      "    </div>",
      "  </div>",
      '  <div class="alert-hero-impact">',
      '    <div class="impact-tile">',
      '      <p class="metric-label">Impact</p>',
      '      <strong>' + logic.formatCurrency(topAlert.monthlyLossRM) + "</strong>",
      '      <span>Monthly loss if unresolved</span>',
      "    </div>",
      '    <div class="impact-tile">',
      '      <p class="metric-label">Carbon</p>',
      '      <strong>' + formatCarbonImpact(topAlert.carbonKg) + "</strong>",
      '      <span>Linked to after-hours load</span>',
      "    </div>",
      '    <div class="impact-tile">',
      '      <p class="metric-label">Energy</p>',
      '      <strong>' + topAlert.kwhLoss + " kWh</strong>",
      '      <span>Above the expected closing baseline</span>',
      "    </div>",
      "  </div>",
      "</section>"
    ].join("");
  }

  function secondaryStat(label, value, note, tone) {
    return [
      '<article class="secondary-stat-card' + (tone ? " " + tone : "") + '">',
      '  <p class="metric-label">' + label + "</p>",
      '  <strong>' + value + "</strong>",
      '  <p class="muted-copy">' + note + "</p>",
      "</article>"
    ].join("");
  }

  function renderAISummary(profile) {
    var snapshot = dashboardScenario(profile);

    return [
      '<section class="card ai-summary-card">',
      '  <div class="card-head">',
      '    <div>',
      '      <p class="section-kicker">AI Insight (New Section)</p>',
      '      <h3>Monthly AI Summary</h3>',
      "    </div>",
      "  </div>",
      '  <div class="ai-summary-grid">',
      '    <div class="ai-summary-panel">',
      '      <p class="ai-summary-copy">' + snapshot.aiInsightCopy + "</p>",
      '      <div class="behavior-insight-card">',
      '        <span class="category-pill behavior-pill">' + snapshot.behaviorTitle + "</span>",
      '        <p>' + snapshot.behaviorText + "</p>",
      "      </div>",
      "    </div>",
      '    <div class="simulation-panel">',
      '      <button class="primary-button simulate-impact-button" id="simulate-impact" type="button">&#9654; Simulate Impact</button>',
      '      <p class="muted-copy">Digital twin preview for the current action plan.</p>',
      (state.showSimulation
        ? [
          '<div class="simulation-output">',
          '  <p>If all recommendations are applied:</p>',
          '  <strong>&#128176; Save ' + logic.formatCurrency(snapshot.simulatedSavings).replace("RM ", "RM") + '/month</strong>',
          '  <strong>&#127793; Reduce ' + snapshot.simulatedCarbonKg + ' kg CO<sub>2</sub></strong>',
          '  <strong>&#127941; Green Score: ' + snapshot.currentGreenScore + " -> " + snapshot.projectedGreenScore + "</strong>",
          "</div>"
        ].join("")
        : '<div class="simulation-placeholder">Preview cost, carbon, and score uplift before taking action.</div>'),
      "    </div>",
      "  </div>",
      "</section>"
    ].join("");
  }

  function createLineChart(values, strokeClass) {
    var width = 620;
    var height = 230;
    var padding = 18;
    var min = Math.min.apply(null, values);
    var max = Math.max.apply(null, values);
    var range = max - min || 1;

    var points = values.map(function (value, index) {
      var x = padding + (index * (width - (padding * 2)) / Math.max(values.length - 1, 1));
      var y = height - padding - (((value - min) / range) * (height - (padding * 2)));
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");

    var areaPoints = padding + "," + (height - padding) + " " + points + " " + (width - padding) + "," + (height - padding);

    return [
      '<svg class="chart-svg" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="trend chart">',
      '  <polygon class="chart-area ' + strokeClass + '" points="' + areaPoints + '"></polygon>',
      '  <polyline class="chart-line ' + strokeClass + '" points="' + points + '"></polyline>',
      values.map(function (value, index) {
        var x = padding + (index * (width - (padding * 2)) / Math.max(values.length - 1, 1));
        var y = height - padding - (((value - min) / range) * (height - (padding * 2)));
        return '<circle class="chart-point ' + strokeClass + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4"></circle>';
      }).join(""),
      "</svg>"
    ].join("");
  }

  function createBarTrend(values, labels, tone) {
    var max = Math.max.apply(null, values);

    return [
      '<div class="bar-trend">',
      values.map(function (value, index) {
        var height = Math.max(18, Math.round((value / max) * 100));
        return [
          '<div class="bar-trend-item">',
          '  <div class="bar-trend-bar ' + tone + '" style="height:' + height + '%"></div>',
          '  <span class="bar-trend-label">' + labels[index] + "</span>",
          "  <span class=\"bar-trend-value\">" + value + "</span>",
          "</div>"
        ].join("");
      }).join(""),
      "</div>"
    ].join("");
  }

  function createTeamBars(rows) {
    var maxScore = Math.max.apply(null, rows.map(function (row) {
      return row.score;
    })) || 100;

    return rows.map(function (row) {
      var width = Math.round((row.score / maxScore) * 100);
      return [
        '<div class="team-bar-row">',
        '  <div class="team-bar-head">',
        '    <span>' + row.team + "</span>",
        '    <span>' + row.score + "/100</span>",
        "  </div>",
        '  <div class="team-bar-track"><div class="team-bar-fill" style="width:' + width + '%"></div></div>',
        '  <div class="team-bar-meta"><span>' + row.badge + "</span><span>" + row.incidents + " incidents</span></div>",
        "</div>"
      ].join("");
    }).join("");
  }

  function renderKitchenLayoutPanel(profile) {
    var layoutData = getKitchenLayoutData(profile);
    var selected = getSelectedAppliance(layoutData);
    var highCount = layoutData.appliances.filter(function (appliance) {
      return appliance.priority === "high";
    }).length;
    var moderateCount = layoutData.appliances.filter(function (appliance) {
      return appliance.priority === "medium";
    }).length;
    var totalMonthlyLoss = layoutData.appliances.reduce(function (sum, appliance) {
      return sum + (appliance.monthlyLossRM || 0);
    }, 0);

    return card(
      "Restaurant Layout",
      [
        '<div class="layout-hero-wrap">',
        '  <div class="layout-hero-sidebar">',
        '    <div class="layout-hero-stats">',
        '      <div class="layout-hero-stat"><span>High priority</span><strong>' + highCount + " appliances</strong></div>",
        '      <div class="layout-hero-stat"><span>Moderate risk</span><strong>' + moderateCount + " appliances</strong></div>",
        '      <div class="layout-hero-stat"><span>Estimated loss</span><strong>' + logic.formatCurrency(totalMonthlyLoss) + "/month</strong></div>",
        '      <div class="layout-hero-stat"><span>AI updated</span><strong>' + data.currentDateLabel + "</strong></div>",
        "    </div>",
        renderApplianceDetails(selected),
        "  </div>",
        '  <div class="kitchen-layout-map-column">',
        '    <div class="kitchen-layout-board">',
        presetZones(layoutData.zones),
        layoutData.appliances.map(function (appliance) {
          return [
            '<button type="button" class="appliance-marker ' + appliance.priority + (selected.id === appliance.id ? " selected" : "") + '"',
            ' data-appliance-id="' + appliance.id + '"',
            ' style="left:' + appliance.x + "%;top:" + appliance.y + "%;width:" + appliance.w + "%;height:" + appliance.h + '%;">',
            '  <span class="appliance-marker-label">' + appliance.shortLabel + "</span>",
            '  <div class="appliance-tooltip">',
            '    <strong>' + appliance.label + "</strong>",
            '    <span>' + appliance.priority.toUpperCase() + " / " + appliance.currentLoadKw.toFixed(1) + " kW live</span>",
            '    <span>' + appliance.zone + " / " + appliance.owner + "</span>",
            "  </div>",
            "</button>"
          ].join("");
        }).join(""),
        "    </div>",
        '    <div class="kitchen-layout-legend">',
        '      <span><i class="legend-dot high"></i> High Priority</span>',
        '      <span><i class="legend-dot medium"></i> Moderate</span>',
        '      <span><i class="legend-dot normal"></i> Stable</span>',
        '      <span class="layout-hint">Hover for quick details / click any appliance for AI reasoning.</span>',
        "    </div>",
        "  </div>",
        "</div>"
      ].join(""),
      "Live appliance view",
      "kitchen-layout-card"
    );
  }

  function presetZones(zones) {
    return zones.map(function (zone) {
      return '<div class="kitchen-zone" style="left:' + zone.x + "%;top:" + zone.y + "%;width:" + zone.w + "%;height:" + zone.h + '%;"><span>' + zone.label + "</span></div>";
    }).join("");
  }

  function renderApplianceDetails(appliance) {
    var detailTone = appliance.priority === "high" ? "high" : appliance.priority === "medium" ? "medium" : "normal";

    return [
      '<aside class="appliance-detail-card ' + detailTone + '">',
      '  <div class="appliance-detail-head">',
      '    <div>',
      '      <p class="section-kicker">Selected appliance</p>',
      '      <h4>' + appliance.label + "</h4>",
      '      <p class="muted-copy">' + appliance.zone + " / " + appliance.owner + "</p>",
      "    </div>",
      '    <span class="badge ' + (appliance.priority === "high" ? "critical" : appliance.priority) + '">' + (appliance.priority === "high" ? "High Priority" : appliance.priority === "medium" ? "Moderate" : "Stable") + "</span>",
      "  </div>",
      '  <p class="appliance-detail-summary">' + appliance.summary + "</p>",
      '  <div class="detail-stat-grid">',
      '    <div class="detail-stat"><span>Live usage</span><strong>' + appliance.currentLoadKw.toFixed(1) + " kW</strong></div>",
      '    <div class="detail-stat"><span>Expected baseline</span><strong>' + appliance.baselineLoadKw.toFixed(1) + " kW</strong></div>",
      '    <div class="detail-stat"><span>After-hours runtime</span><strong>' + (appliance.afterHoursMinutes ? appliance.afterHoursMinutes + " min" : "None") + "</strong></div>",
      '    <div class="detail-stat"><span>Weekly incidents</span><strong>' + appliance.weeklyIncidents + "</strong></div>",
      '    <div class="detail-stat"><span>Estimated loss</span><strong>' + (appliance.monthlyLossRM ? logic.formatCurrency(appliance.monthlyLossRM) : "Low") + "</strong></div>",
      '    <div class="detail-stat"><span>Carbon impact</span><strong>' + (appliance.carbonKg ? appliance.carbonKg + " kg CO<sub>2</sub>" : "Stable") + "</strong></div>",
      "  </div>",
      '  <div class="detail-block">',
      '    <p class="section-kicker">Why AI flagged this</p>',
      '    <p class="muted-copy">' + appliance.usageNote + "</p>",
      "  </div>",
      '  <div class="detail-block">',
      '    <p class="section-kicker">AI reasoning</p>',
      '    <div class="detail-reason-list">',
      appliance.aiReasoning.map(function (reason) {
        return '<div class="detail-reason-item">' + reason + "</div>";
      }).join(""),
      "    </div>",
      "  </div>",
      '  <div class="detail-block">',
      '    <p class="section-kicker">Recommended next step</p>',
      '    <div class="detail-callout">' + appliance.recommendation + "</div>",
      "  </div>",
      '  <p class="detail-footnote">Last seen at ' + appliance.lastChecked + " / Usage state based on mock sensors and AI simulation.</p>",
      "</aside>"
    ].join("");
  }

  function renderRecommendationsTable(profile) {
    var snapshot = dashboardScenario(profile);

    return card(
      "Top Actions",
      [
        '<div class="list-table-head">',
        '  <span>Recommendation</span>',
        '  <span>Priority</span>',
        '  <span>Savings</span>',
        "  <span>Impact</span>",
        "</div>",
        '<div class="list-table-body">',
        profile.recommendations.map(function (recommendation, index) {
          var title = recommendation.category === "Staff Behavior" ? "&#128104;&#8205;&#127859; Behavior Insight (AI Detected)" : recommendation.title;
          var detail = recommendation.category === "Staff Behavior" ? snapshot.behaviorText : recommendation.detail;

          return [
            '<div class="list-table-row">',
            '  <div class="list-table-main">',
            '    <span class="recommendation-rank">' + (index + 1) + "</span>",
            '    <div>',
            '      <strong>' + title + "</strong>",
            '      <p class="muted-copy">' + detail + "</p>",
            "    </div>",
            "  </div>",
            '  <span class="badge ' + recommendation.priority.toLowerCase() + '">' + recommendation.priority + "</span>",
            '  <span>' + logic.formatCurrency(recommendation.savingsRM) + "</span>",
            '  <span>' + recommendation.impactLabel + "</span>",
            "</div>"
          ].join("");
        }).join(""),
        "</div>"
      ].join(""),
      "Top actions ranked by cost & carbon impact",
      "table-card"
    );
  }

  function renderTeamComparisonCard(profile) {
    var snapshot = dashboardScenario(profile);

    return card(
      "Team Performance",
      [
        '<div class="behavior-insight-card compact">',
        '  <span class="category-pill behavior-pill">' + snapshot.behaviorTitle + "</span>",
        '  <p>' + snapshot.behaviorText + "</p>",
        "</div>",
        '<div class="split-bars-card">',
        profile.leaderboard.map(function (team) {
          var trend = leaderboardTrend(team);
          return [
            '<div class="split-bar-row">',
            '  <div class="split-bar-head">',
            '    <span>' + team.team + "</span>",
            '    <span>' + team.score + "/100 / " + team.incidents + " incidents</span>",
            "  </div>",
            '  <div class="split-bar-track"><div class="split-bar-fill score" style="width:' + team.score + '%"></div></div>',
            '  <div class="split-bar-track incidents"><div class="split-bar-fill incidents" style="width:' + Math.min(100, team.incidents * 18) + '%"></div></div>',
            '  <div class="split-bar-foot"><span>Score</span><span class="trend-pill ' + trend.direction + '">' + trend.label + "</span></div>",
            "</div>"
          ].join("");
        }).join(""),
        "</div>"
      ].join(""),
      "Shift behavior"
    );
  }

  function renderApplianceWatchlist(profile) {
    var layoutData = getKitchenLayoutData(profile);
    var selected = getSelectedAppliance(layoutData);
    var priorityRank = { high: 3, medium: 2, normal: 1 };
    var watchlist = layoutData.appliances.slice().sort(function (left, right) {
      if (priorityRank[right.priority] !== priorityRank[left.priority]) {
        return priorityRank[right.priority] - priorityRank[left.priority];
      }

      if ((right.monthlyLossRM || 0) !== (left.monthlyLossRM || 0)) {
        return (right.monthlyLossRM || 0) - (left.monthlyLossRM || 0);
      }

      return right.currentLoadKw - left.currentLoadKw;
    }).slice(0, 5);

    return card(
      "Priority Appliances",
      [
        '<div class="watchlist-stack">',
        watchlist.map(function (appliance) {
          var statusLabel = appliance.priority === "high" ? "High" : appliance.priority === "medium" ? "Moderate" : "Stable";
          return [
            '<button type="button" class="appliance-watch-row ' + appliance.priority + (selected.id === appliance.id ? " selected" : "") + '" data-appliance-id="' + appliance.id + '">',
            '  <div class="watch-row-main">',
            '    <strong>' + appliance.label + "</strong>",
            '    <span>' + appliance.zone + " / " + appliance.owner + "</span>",
            "  </div>",
            '  <div class="watch-row-side">',
            '    <span class="badge ' + (appliance.priority === "high" ? "critical" : appliance.priority) + '">' + statusLabel + "</span>",
            '    <strong>' + appliance.currentLoadKw.toFixed(1) + " kW</strong>",
            '    <span>' + (appliance.monthlyLossRM ? logic.formatCurrency(appliance.monthlyLossRM) + "/mo" : "Within baseline") + "</span>",
            "  </div>",
            "</button>"
          ].join("");
        }).join(""),
        "</div>"
      ].join(""),
      "Device watchlist",
      "watchlist-card"
    );
  }

  function createRadarChart(points) {
    var size = 260;
    var center = size / 2;
    var radius = 86;
    var labels = points.map(function (point) {
      return point.label;
    });

    function axisPoint(index, scale) {
      var angle = (-Math.PI / 2) + ((Math.PI * 2 * index) / points.length);
      return {
        x: center + (Math.cos(angle) * radius * scale),
        y: center + (Math.sin(angle) * radius * scale)
      };
    }

    var polygons = [0.25, 0.5, 0.75, 1].map(function (scale) {
      return points.map(function (_, index) {
        var point = axisPoint(index, scale);
        return point.x.toFixed(1) + "," + point.y.toFixed(1);
      }).join(" ");
    });

    var dataPolygon = points.map(function (point, index) {
      var scaled = point.value / 100;
      var coordinate = axisPoint(index, scaled);
      return coordinate.x.toFixed(1) + "," + coordinate.y.toFixed(1);
    }).join(" ");

    return [
      '<svg class="radar-chart" viewBox="0 0 ' + size + " " + size + '" role="img" aria-label="risk profile chart">',
      polygons.map(function (polygon) {
        return '<polygon class="radar-grid" points="' + polygon + '"></polygon>';
      }).join(""),
      points.map(function (_, index) {
        var linePoint = axisPoint(index, 1);
        return '<line class="radar-axis" x1="' + center + '" y1="' + center + '" x2="' + linePoint.x.toFixed(1) + '" y2="' + linePoint.y.toFixed(1) + '"></line>';
      }).join(""),
      '<polygon class="radar-data" points="' + dataPolygon + '"></polygon>',
      points.map(function (point, index) {
        var dataPoint = axisPoint(index, point.value / 100);
        var labelPoint = axisPoint(index, 1.18);
        return [
          '<circle class="radar-dot" cx="' + dataPoint.x.toFixed(1) + '" cy="' + dataPoint.y.toFixed(1) + '" r="3.5"></circle>',
          '<text class="radar-label" x="' + labelPoint.x.toFixed(1) + '" y="' + labelPoint.y.toFixed(1) + '">' + point.label + "</text>"
        ].join("");
      }).join(""),
      "</svg>"
    ].join("");
  }

  function renderRiskProfileCard(profile) {
    var hvac = profile.alerts.filter(function (alert) {
      return alert.device.toLowerCase().indexOf("ac") !== -1;
    }).length * 24;
    var lighting = profile.alerts.filter(function (alert) {
      return alert.device.toLowerCase().indexOf("light") !== -1;
    }).length * 22;
    var cooling = profile.alerts.filter(function (alert) {
      return alert.device.toLowerCase().indexOf("chiller") !== -1 || alert.device.toLowerCase().indexOf("cool") !== -1;
    }).length * 20;
    var prep = Math.min(100, profile.foodWaste);
    var shutdown = Math.min(100, profile.alerts.length * 26);
    var staff = Math.min(100, profile.teamIncidents.reduce(function (sum, incident) {
      return sum + incident.count;
    }, 0) * 6);
    var points = [
      { label: "HVAC", value: Math.max(16, hvac) },
      { label: "Lighting", value: Math.max(12, lighting) },
      { label: "Cooling", value: Math.max(14, cooling) },
      { label: "Prep", value: Math.max(18, prep) },
      { label: "Shutdown", value: Math.max(20, shutdown) },
      { label: "Staff", value: Math.max(18, staff) }
    ];

    return card(
      "Risk Profile",
      [
        '<div class="risk-profile-card">',
        createRadarChart(points),
        '<div class="risk-profile-legend">',
        points.map(function (point) {
          return '<span><i class="legend-dot normal"></i>' + point.label + " / " + point.value + "</span>";
        }).join(""),
        "</div>",
        "</div>"
      ].join(""),
      "AI category scan"
    );
  }

  function recommendationCard(recommendation, index) {
    return [
      '<article class="recommendation-card" tabindex="0">',
      '  <div class="recommendation-meta">',
      '    <div class="recommendation-headline">',
      '      <span class="recommendation-rank">' + (index + 1) + "</span>",
      '      <div>',
      '        <span class="badge ' + recommendation.priority.toLowerCase() + '">' + recommendation.priority + "</span>",
      '        <span class="category-pill recommendation-type">' + recommendation.category + "</span>",
      "      </div>",
      "    </div>",
      '    <span class="recommendation-label">Recommended</span>',
      "  </div>",
      '  <h4>' + recommendation.title + "</h4>",
      '  <p class="muted-copy">' + recommendation.detail + "</p>",
      '  <div class="recommendation-impact">',
      '    <span>' + logic.formatCurrency(recommendation.savingsRM) + "</span>",
      '    <span>' + recommendation.carbonKg + " kg CO<sub>2</sub></span>",
      '    <span>' + recommendation.impactLabel + "</span>",
      "  </div>",
      "</article>"
    ].join("");
  }

  function renderDashboard(profile) {
    var snapshot = dashboardScenario(profile);

    return [
      '<div class="dashboard-overview-stack">',
      '  <div class="dashboard-metric-grid">',
      metricCard("&#128176; Savings", logic.formatCurrency(profile.potentialSavings), "Top actions ranked by cost & carbon impact.", "savings", "primary-metric"),
      metricCard("&#127793; Carbon", formatCarbonValue(profile.carbonEstimate), "Estimated monthly carbon footprint.", "carbon", "primary-metric"),
      metricCard("&#9889; Energy", logic.formatKwh(profile.monthlyEnergy), "After-hours load is the biggest energy drag.", "energy", "primary-metric"),
      "  </div>",
      '<div class="dashboard-secondary-grid">',
      secondaryStat("Predicted food waste", logic.formatKg(profile.foodWaste), snapshot.foodWasteDriver, "waste"),
      secondaryStat("Current green score", snapshot.currentGreenScore + "/100", "Before recommendation rollout", "score"),
      secondaryStat("AI update", data.currentDateLabel, "Live prototype snapshot", "mini"),
      "</div>",
      renderAISummary(profile),
      alertHero(profile),
      renderKitchenLayoutPanel(profile),
      "</div>",
      '<div class="dashboard-bottom-grid">',
      renderRecommendationsTable(profile),
      renderTeamComparisonCard(profile),
      renderApplianceWatchlist(profile),
      "</div>"
    ].join("");
  }

  function renderStaff(profile) {
    var insights = logic.getStaffInsights(state.restaurantId, state.month, state.shift);
    var shiftOptions = ["All shifts", "AM", "PM", "Closing"];

    return [
      '<div class="segmented">',
      shiftOptions.map(function (shift) {
        return '<button class="segment-button' + (state.shift === shift ? " active" : "") + '" data-shift="' + shift + '">' + shift + "</button>";
      }).join(""),
      "</div>",
      '<div class="content-grid two-up">',
      card(
        "Behavior Score by Team",
        insights.comparison.length
          ? createTeamBars(insights.comparison)
          : '<div class="empty-state">No team score data for this shift yet.</div>',
        "Compare teams"
      ),
      card(
        "AI Nudges",
        '<div class="stack">' + insights.nudges.map(function (nudge) {
          return [
            '<article class="nudge-card ' + nudge.tone + '">',
            '  <span class="category-pill">' + nudge.team + "</span>",
            '  <p>' + nudge.text + "</p>",
            "</article>"
          ].join("");
        }).join("") + "</div>",
        "Coach the team"
      ),
      "</div>",
      '<div class="content-grid two-up">',
      card(
        "Repeated Waste Incidents",
        insights.incidents.length
          ? '<div class="incident-grid">' + insights.incidents.map(function (incident) {
            return [
              '<article class="insight-card">',
              '  <div class="recommendation-meta">',
              '    <span class="badge ' + incident.severity + '">' + incident.severity + "</span>",
              '    <span class="category-pill">' + incident.team + "</span>",
              "  </div>",
              '  <h4>' + incident.label + "</h4>",
              '  <p class="muted-copy">' + incident.count + " repeats this month</p>",
              '  <p class="impact-copy">' + incident.nudge + "</p>",
              "</article>"
            ].join("");
          }).join("") + "</div>"
          : '<div class="empty-state">No repeated incidents for this shift.</div>',
        "Waste patterns"
      ),
      card(
        "After-Hours Activity",
        insights.activity.length
          ? [
            '<div class="table-wrap">',
            '  <table class="data-table">',
            "    <thead><tr><th>Day</th><th>Team</th><th>Device</th><th>Duration</th><th>kWh</th></tr></thead>",
            "    <tbody>",
            insights.activity.map(function (row) {
              return "<tr><td>" + row.day + "</td><td>" + row.team + "</td><td>" + row.device + "</td><td>" + row.durationMinutes + " min</td><td>" + row.kwh + "</td></tr>";
            }).join(""),
            "    </tbody>",
            "  </table>",
            "</div>"
          ].join("")
          : '<div class="empty-state">No after-hours activity logged for this shift.</div>',
        "Track after close"
      ),
      "</div>",
      card(
        "Behavior Scoreboard",
        '<div class="scoreboard-grid">' + profile.leaderboard.map(function (team) {
          return [
            '<article class="team-score-card">',
            '  <p class="metric-label">' + team.team + "</p>",
            '  <h4>' + team.score + "/100</h4>",
            '  <p class="muted-copy">' + team.badge + " / " + team.incidents + " incidents / " + team.points + " pts</p>",
            "</article>"
          ].join("");
        }).join("") + "</div>",
        "Engage"
      )
    ].join("");
  }

  function renderFood(profile) {
    var forecast = logic.getFoodForecast(state.restaurantId, state.item, state.month, state.range);

    return [
      '<div class="content-grid food-top-row">',
      card(
        "Menu Item",
        [
          '<label class="field full-width">',
          "  <span>Item selector</span>",
          '  <select id="item-select">',
          data.menuItems.map(function (item) {
            return '<option value="' + item + '"' + (state.item === item ? " selected" : "") + ">" + item + "</option>";
          }).join(""),
          "  </select>",
          "</label>",
          '<div class="segmented tight">',
          '<button class="segment-button' + (state.range === 7 ? " active" : "") + '" data-range="7">Last 7 days</button>',
          '<button class="segment-button' + (state.range === 30 ? " active" : "") + '" data-range="30">Last 30 days</button>',
          "</div>"
        ].join(""),
        "Choose a product"
      ),
      card(
        "Forecast Summary",
        [
          '<div class="forecast-summary">',
          '  <div><span class="metric-label">Predicted demand tomorrow</span><strong>' + forecast.predictedDemand + " units</strong></div>",
          '  <div><span class="metric-label">Suggested prep quantity</span><strong>' + forecast.recommendedPrep + " units</strong></div>",
          '  <div><span class="metric-label">Expected waste reduction</span><strong>' + logic.formatPercent(forecast.wasteReduction) + "</strong></div>",
          "  <div><span class=\"metric-label\">Risk tag</span><strong>" + forecast.riskLevel + "</strong></div>",
          "</div>"
        ].join(""),
        "AI output"
      ),
      "</div>",
      '<div class="content-grid two-up">',
      card(
        "Sales Trend",
        [
          '<div class="chart-wrap">',
          createLineChart(forecast.series, "cyan"),
          '<div class="chart-footer"><span>' + state.range + '-day trend</span><span>' + state.item + "</span></div>",
          "</div>"
        ].join(""),
        "Historical demand"
      ),
      card(
        "Prep Recommendation",
        [
          '<article class="forecast-card">',
          '  <span class="category-pill">AI recommendation</span>',
          '  <h4>' + forecast.suggestedAction + "</h4>",
          '  <p class="muted-copy">Prepare ' + forecast.recommendedPrep + ' units instead of ' + forecast.defaultPrep + ' to lower avoidable waste.</p>',
          '  <div class="recommendation-impact">',
          '    <span>' + forecast.expectedWasteKg + " kg less waste</span>",
          '    <span>' + logic.formatPercent(forecast.wasteReduction) + " reduction</span>",
          '    <span>' + forecast.riskLevel + "</span>",
          "  </div>",
          "</article>",
          '<div class="confidence-note">' + forecast.confidenceNote + "</div>"
        ].join(""),
        "Suggested action"
      ),
      "</div>",
      card(
        "Menu Watchlist",
        '<div class="scoreboard-grid">' + data.menuItems.map(function (item) {
          var itemForecast = logic.getFoodForecast(state.restaurantId, item, state.month, 30);
          return [
            '<article class="team-score-card' + (item === state.item ? " selected" : "") + '">',
            '  <p class="metric-label">' + item + "</p>",
            '  <h4>' + itemForecast.predictedDemand + " units</h4>",
            '  <p class="muted-copy">Prep ' + itemForecast.recommendedPrep + " / " + logic.formatPercent(itemForecast.wasteReduction) + ' waste reduction</p>',
            "</article>"
          ].join("");
        }).join("") + "</div>",
        "Compare items"
      )
    ].join("");
  }

  function uploadBox(id, label, note, accept) {
    return [
      '<label class="upload-box" for="' + id + '">',
      '  <input type="file" id="' + id + '" accept="' + accept + '" hidden>',
      '  <span class="upload-tag">' + label + "</span>",
      '  <h4>Upload ' + label + "</h4>",
      '  <p class="muted-copy">' + note + "</p>",
      '  <span class="upload-cta">Choose file</span>',
      "</label>"
    ].join("");
  }

  function renderUploads(profile) {
    var uploads = getUploadsForRestaurant(state.restaurantId);
    var summary = logic.getUploadSummary(state.restaurantId, state.month, uploads);

    return [
      '<div class="workflow-strip">',
      '  <span>1. Upload utility bill</span>',
      '  <span>2. Upload sales CSV</span>',
      '  <span>3. Detect anomalies</span>',
      '  <span>4. Export manager report</span>',
      "</div>",
      '<div class="content-grid three-up">',
      uploadBox("utility-upload", "Utility bill", "Upload a PDF or CSV to simulate monthly electricity analysis.", ".pdf,.csv"),
      uploadBox("sales-upload", "Sales CSV", "Drop simple sales history for menu-level food waste forecasting.", ".csv"),
      uploadBox("waste-upload", "Waste log", "Optional: add a waste log to improve the quick summary.", ".csv,.xlsx,.txt"),
      "</div>",
      '<div class="content-grid two-up">',
      card(
        "Uploaded Files",
        uploads.length
          ? '<div class="stack">' + uploads.map(function (file) {
            return [
              '<article class="file-row">',
              '  <div>',
              '    <p class="metric-label">' + file.kind + "</p>",
              '    <h4>' + file.name + "</h4>",
              '    <p class="muted-copy">' + Math.max(1, Math.round(file.size / 1024)) + " KB / uploaded " + file.uploadedAt + "</p>",
              "  </div>",
              '  <span class="category-pill">Ready</span>',
              "</article>"
            ].join("");
          }).join("") + "</div>"
          : '<div class="empty-state">No files uploaded yet.</div>',
        "Input data"
      ),
      card(
        "Generated Quick Summary",
        [
          '<div class="summary-grid">',
          metricCard("Alerts detected", String(summary.alertsDetected), "After-hours anomalies and waste patterns found.", "mini"),
          metricCard("High-priority actions", String(summary.highPriorityRecommendations), "Immediate fixes to highlight in the demo.", "mini"),
          metricCard("Predicted savings", logic.formatCurrency(summary.predictedSavings) + "/month", "Estimated monthly savings if top actions are completed.", "mini"),
          metricCard("Estimated CO2 reduction", summary.carbonReductionPct + "%", "Based on the current action set and alert impact.", "mini"),
          "</div>",
          '<p class="summary-copy">' + summary.quickSummary + "</p>",
          '<button class="primary-button" id="export-report">Export manager report</button>',
          '<p class="muted-copy" id="export-status">Creates a text report for the selected restaurant.</p>'
        ].join(""),
        "Output"
      ),
      "</div>"
    ].join("");
  }

  function renderMainContent(profile) {
    if (page === "staff") {
      return renderStaff(profile);
    }

    if (page === "food") {
      return renderFood(profile);
    }

    if (page === "uploads") {
      return renderUploads(profile);
    }

    return renderDashboard(profile);
  }

  function attachGlobalListeners() {
    var restaurantSelect = document.getElementById("restaurant-select");
    var monthSelect = document.getElementById("month-select");
    var themeToggle = document.getElementById("theme-toggle");

    if (restaurantSelect) {
      restaurantSelect.addEventListener("change", function (event) {
        state.restaurantId = event.target.value;
        state.selectedApplianceId = null;
        state.showSimulation = false;
        saveState();
        render();
      });
    }

    if (monthSelect) {
      monthSelect.addEventListener("change", function (event) {
        state.month = event.target.value;
        state.showSimulation = false;
        saveState();
        render();
      });
    }

    if (themeToggle) {
      themeToggle.addEventListener("click", function () {
        state.theme = state.theme === "dark" ? "light" : "dark";
        saveState();
        applyTheme();
        render();
      });
    }
  }

  function attachPageListeners() {
    Array.from(document.querySelectorAll("[data-shift]")).forEach(function (button) {
      button.addEventListener("click", function () {
        state.shift = button.getAttribute("data-shift");
        saveState();
        render();
      });
    });

    var itemSelect = document.getElementById("item-select");
    if (itemSelect) {
      itemSelect.addEventListener("change", function (event) {
        state.item = event.target.value;
        saveState();
        render();
      });
    }

    Array.from(document.querySelectorAll("[data-range]")).forEach(function (button) {
      button.addEventListener("click", function () {
        state.range = Number(button.getAttribute("data-range"));
        saveState();
        render();
      });
    });

    Array.from(document.querySelectorAll("[data-appliance-id]")).forEach(function (button) {
      button.addEventListener("click", function () {
        state.selectedApplianceId = button.getAttribute("data-appliance-id");
        saveState();
        render();
      });
    });

    var simulateImpactButton = document.getElementById("simulate-impact");
    if (simulateImpactButton) {
      simulateImpactButton.addEventListener("click", function () {
        state.showSimulation = !state.showSimulation;
        saveState();
        render();
      });
    }

    [["utility-upload", "Utility bill"], ["sales-upload", "Sales CSV"], ["waste-upload", "Waste log"]].forEach(function (entry) {
      var input = document.getElementById(entry[0]);
      if (!input) {
        return;
      }

      input.addEventListener("change", function (event) {
        var files = Array.from(event.target.files || []);
        if (!files.length) {
          return;
        }

        var uploads = getUploadsForRestaurant(state.restaurantId);
        files.forEach(function (file) {
          uploads.unshift({
            id: entry[0] + "-" + Date.now() + "-" + Math.random().toString(16).slice(2),
            kind: entry[1],
            name: file.name,
            size: file.size || 1024,
            uploadedAt: new Date().toLocaleTimeString("en-MY", { hour: "numeric", minute: "2-digit" })
          });
        });
        saveState();
        render();
      });
    });

    var exportButton = document.getElementById("export-report");
    if (exportButton) {
      exportButton.addEventListener("click", function () {
        var uploads = getUploadsForRestaurant(state.restaurantId);
        var report = logic.buildManagerReport(state.restaurantId, state.month, uploads);
        var blob = new Blob([report], { type: "text/plain" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "energylens-" + state.restaurantId + "-" + state.month.toLowerCase().replace(/\s+/g, "-") + ".txt";
        link.click();
        URL.revokeObjectURL(url);

        var status = document.getElementById("export-status");
        if (status) {
          status.textContent = "Manager report exported for " + logic.getRestaurantProfile(state.restaurantId, state.month).name + ".";
        }
      });
    }
  }

  function render() {
    var profile = logic.getRestaurantProfile(state.restaurantId, state.month);

    applyTheme();
    root.innerHTML = [
      '<div class="shell">',
      createSidebar(profile),
      '  <main class="main-panel">',
      createTopbar(profile),
      '    <section class="page-content">',
      renderMainContent(profile),
      "    </section>",
      "  </main>",
      "</div>"
    ].join("");

    attachGlobalListeners();
    attachPageListeners();
  }

  applyTheme();
  render();
}());
