(function () {
  "use strict";

  var months = ["Apr 2026", "Mar 2026", "Feb 2026"];
  var menuItems = ["Nasi Lemak", "Chicken Rice", "Curry Puff", "Iced Latte", "Sandwich Set"];
  var teamOrder = ["Kitchen AM", "Kitchen PM", "Service AM", "Closing Team"];

  function buildSeries(pattern, length, multiplier, drift) {
    return Array.from({ length: length }, function (_, index) {
      var base = pattern[index % pattern.length];
      var stepDrift = Math.floor(index / pattern.length) * drift;
      var wave = ((index % 5) - 2) * 0.35;
      return Math.max(1, Math.round((base + stepDrift + wave) * multiplier));
    });
  }

  var restaurantSeeds = [
    {
      id: "kopi-satu",
      name: "Kopi Satu Cafe",
      location: "Petaling Jaya",
      descriptor: "Late-closing neighborhood cafe with strong lunch traffic",
      closingHour: 22.5,
      baseEnergy: 2840,
      baseFoodWaste: 42,
      baseSavings: 380,
      benchmarkEnergy: 2520,
      targetWaste: 34,
      actionCompletion: 0.58,
      monthFactors: {
        "Apr 2026": { energy: 1, waste: 1, savings: 1, activity: 1, sales: 1 },
        "Mar 2026": { energy: 1.06, waste: 1.12, savings: 0.91, activity: 1.15, sales: 1.05 },
        "Feb 2026": { energy: 0.94, waste: 0.88, savings: 1.08, activity: 0.82, sales: 0.93 }
      },
      energyPattern: [181, 188, 192, 185, 194, 208, 174, 178, 186, 190, 188, 201, 176, 172],
      wastePattern: [5, 4, 4, 3, 4, 6, 5, 4, 3, 3, 4, 5, 4, 4],
      deviceEvents: [
        {
          device: "Dining area AC",
          hour: 22.58,
          severity: "critical",
          likelyCause: "Manual shutdown missed during closing walkthrough",
          impactKwh: 56,
          monthlyLossRM: 108,
          recommendation: "Schedule AC shutoff at 10 PM"
        },
        {
          device: "Kitchen lights",
          hour: 22.72,
          severity: "high",
          likelyCause: "Final clean-down kept task lights active",
          impactKwh: 24,
          monthlyLossRM: 46,
          recommendation: "Turn off stockroom lights after close"
        },
        {
          device: "Stockroom chiller fan",
          hour: 22.9,
          severity: "medium",
          likelyCause: "Door left ajar during restocking",
          impactKwh: 18,
          monthlyLossRM: 31,
          recommendation: "Add a final chill-room door check to the close checklist"
        }
      ],
      teamIncidents: [
        {
          team: "Kitchen PM",
          shift: "PM",
          label: "left fryer active after close",
          count: 3,
          severity: "high",
          nudge: "Kitchen PM left fryer active after close 3 times this week"
        },
        {
          team: "Closing Team",
          shift: "Closing",
          label: "missed AC shutdown",
          count: 2,
          severity: "high",
          nudge: "Closing Team should complete equipment shutdown checklist"
        },
        {
          team: "Kitchen AM",
          shift: "AM",
          label: "kept prep cooler open during restock",
          count: 2,
          severity: "medium",
          nudge: "Kitchen AM can cut prep-cooler loss by batching ingredient restocks"
        },
        {
          team: "Service AM",
          shift: "AM",
          label: "held display case lights on after breakfast",
          count: 1,
          severity: "low",
          nudge: "Service AM can dim display lights earlier after the breakfast rush"
        }
      ],
      afterHoursActivity: [
        { day: "Mon", team: "Closing Team", shift: "Closing", device: "Dining area AC", durationMinutes: 42, kwh: 14.3 },
        { day: "Tue", team: "Kitchen PM", shift: "PM", device: "Fryer bank", durationMinutes: 27, kwh: 10.1 },
        { day: "Wed", team: "Closing Team", shift: "Closing", device: "Kitchen lights", durationMinutes: 21, kwh: 4.8 },
        { day: "Thu", team: "Kitchen PM", shift: "PM", device: "Soup warmer", durationMinutes: 18, kwh: 3.7 },
        { day: "Fri", team: "Closing Team", shift: "Closing", device: "Stockroom chiller fan", durationMinutes: 15, kwh: 3.2 }
      ],
      menuProfiles: {
        "Nasi Lemak": { pattern: [38, 42, 44, 40, 37, 50, 53], factor: 1, defaultPrep: 46, holdback: 2, wasteKgPerUnit: 0.18, suggestedAction: "Forecast suggests lower lunch demand tomorrow." },
        "Chicken Rice": { pattern: [30, 31, 34, 33, 31, 39, 41], factor: 0.96, defaultPrep: 37, holdback: 2, wasteKgPerUnit: 0.19, suggestedAction: "Trim late-evening prep by one half tray." },
        "Curry Puff": { pattern: [24, 26, 22, 23, 21, 29, 28], factor: 1.04, defaultPrep: 30, holdback: 3, wasteKgPerUnit: 0.08, suggestedAction: "Prepare 20% less pastry on Tuesdays." },
        "Iced Latte": { pattern: [27, 31, 34, 33, 30, 37, 39], factor: 1.08, defaultPrep: 36, holdback: 1, wasteKgPerUnit: 0.12, suggestedAction: "Reduce dining area cooling by 1 deg C after 9 PM." },
        "Sandwich Set": { pattern: [17, 18, 19, 18, 16, 23, 24], factor: 1.02, defaultPrep: 22, holdback: 2, wasteKgPerUnit: 0.15, suggestedAction: "Prepare fewer sandwich sets for weekday evenings." }
      }
    },
    {
      id: "aneka-retail",
      name: "Aneka Retail",
      location: "Shah Alam",
      descriptor: "Food retail concept with mixed grab-and-go demand",
      closingHour: 22,
      baseEnergy: 3260,
      baseFoodWaste: 51,
      baseSavings: 420,
      benchmarkEnergy: 2920,
      targetWaste: 39,
      actionCompletion: 0.49,
      monthFactors: {
        "Apr 2026": { energy: 1, waste: 1, savings: 1, activity: 1, sales: 1 },
        "Mar 2026": { energy: 1.08, waste: 1.16, savings: 0.94, activity: 1.22, sales: 1.07 },
        "Feb 2026": { energy: 0.96, waste: 0.91, savings: 1.06, activity: 0.88, sales: 0.95 }
      },
      energyPattern: [205, 214, 219, 211, 224, 232, 196, 202, 211, 218, 216, 226, 201, 198],
      wastePattern: [6, 5, 6, 4, 5, 7, 6, 5, 4, 5, 5, 6, 5, 4],
      deviceEvents: [
        {
          device: "Back-of-house AC",
          hour: 22.34,
          severity: "critical",
          likelyCause: "Closing sequence started late after inventory count",
          impactKwh: 61,
          monthlyLossRM: 117,
          recommendation: "Schedule AC shutoff at 10 PM"
        },
        {
          device: "Kitchen lights",
          hour: 22.51,
          severity: "high",
          likelyCause: "Restock team left cleaning station active",
          impactKwh: 29,
          monthlyLossRM: 55,
          recommendation: "Turn off stockroom lights after close"
        },
        {
          device: "Beverage chiller strip",
          hour: 22.67,
          severity: "medium",
          likelyCause: "Promotional display doors reopened during close",
          impactKwh: 19,
          monthlyLossRM: 34,
          recommendation: "Reduce display-cooler standby time after 9 PM"
        }
      ],
      teamIncidents: [
        {
          team: "Kitchen PM",
          shift: "PM",
          label: "left hot holding cabinet on",
          count: 4,
          severity: "high",
          nudge: "Kitchen PM has the highest after-hours device usage this week"
        },
        {
          team: "Closing Team",
          shift: "Closing",
          label: "missed kitchen lighting shutdown",
          count: 3,
          severity: "high",
          nudge: "Closing Team should complete equipment shutdown checklist"
        },
        {
          team: "Kitchen AM",
          shift: "AM",
          label: "overfilled prep cooler during restock",
          count: 2,
          severity: "medium",
          nudge: "Kitchen AM can stage batches to reduce cooler recovery load"
        },
        {
          team: "Service AM",
          shift: "AM",
          label: "held warmers during off-peak hours",
          count: 2,
          severity: "medium",
          nudge: "Service AM can power down warmers earlier after breakfast"
        }
      ],
      afterHoursActivity: [
        { day: "Mon", team: "Closing Team", shift: "Closing", device: "Back-of-house AC", durationMinutes: 48, kwh: 16.2 },
        { day: "Tue", team: "Kitchen PM", shift: "PM", device: "Hot holding cabinet", durationMinutes: 31, kwh: 12.8 },
        { day: "Wed", team: "Closing Team", shift: "Closing", device: "Kitchen lights", durationMinutes: 24, kwh: 5.7 },
        { day: "Thu", team: "Kitchen PM", shift: "PM", device: "Rice warmer", durationMinutes: 22, kwh: 4.6 },
        { day: "Fri", team: "Service AM", shift: "AM", device: "Display light bank", durationMinutes: 12, kwh: 2.4 }
      ],
      menuProfiles: {
        "Nasi Lemak": { pattern: [34, 38, 40, 37, 35, 47, 49], factor: 0.94, defaultPrep: 43, holdback: 2, wasteKgPerUnit: 0.18, suggestedAction: "Forecast suggests lower lunch demand tomorrow." },
        "Chicken Rice": { pattern: [32, 34, 35, 33, 30, 40, 42], factor: 1.02, defaultPrep: 38, holdback: 2, wasteKgPerUnit: 0.2, suggestedAction: "Reduce rice batch size during weekday evenings." },
        "Curry Puff": { pattern: [26, 28, 25, 24, 23, 31, 30], factor: 1.08, defaultPrep: 33, holdback: 3, wasteKgPerUnit: 0.08, suggestedAction: "Prepare 20% less pastry on Tuesdays." },
        "Iced Latte": { pattern: [29, 32, 35, 33, 31, 38, 40], factor: 1.06, defaultPrep: 37, holdback: 2, wasteKgPerUnit: 0.12, suggestedAction: "Reduce dining area cooling by 1 deg C after 9 PM." },
        "Sandwich Set": { pattern: [19, 20, 21, 19, 18, 24, 25], factor: 1.03, defaultPrep: 24, holdback: 2, wasteKgPerUnit: 0.16, suggestedAction: "Scale back the evening grab-and-go tray by 10%." }
      }
    },
    {
      id: "dapur-rasa",
      name: "Dapur Rasa",
      location: "Kuala Lumpur",
      descriptor: "Compact city kitchen with tighter controls and stronger compliance",
      closingHour: 21.5,
      baseEnergy: 2480,
      baseFoodWaste: 33,
      baseSavings: 290,
      benchmarkEnergy: 2380,
      targetWaste: 30,
      actionCompletion: 0.76,
      monthFactors: {
        "Apr 2026": { energy: 1, waste: 1, savings: 1, activity: 1, sales: 1 },
        "Mar 2026": { energy: 1.03, waste: 1.09, savings: 0.92, activity: 1.08, sales: 1.02 },
        "Feb 2026": { energy: 0.95, waste: 0.9, savings: 1.05, activity: 0.79, sales: 0.94 }
      },
      energyPattern: [161, 168, 172, 169, 175, 183, 157, 160, 167, 171, 169, 178, 158, 155],
      wastePattern: [4, 3, 4, 3, 3, 5, 4, 3, 3, 3, 3, 4, 3, 3],
      deviceEvents: [
        {
          device: "Kitchen lights",
          hour: 21.74,
          severity: "high",
          likelyCause: "Final prep station left active after clean-down",
          impactKwh: 17,
          monthlyLossRM: 32,
          recommendation: "Turn off stockroom lights after close"
        },
        {
          device: "Dining area AC",
          hour: 21.61,
          severity: "medium",
          likelyCause: "Front area cooled for late takeaway pickups",
          impactKwh: 13,
          monthlyLossRM: 25,
          recommendation: "Reduce dining area cooling by 1 deg C after 9 PM"
        }
      ],
      teamIncidents: [
        {
          team: "Kitchen PM",
          shift: "PM",
          label: "left broth warmer active after close",
          count: 2,
          severity: "medium",
          nudge: "Kitchen PM should power down broth warmer during close"
        },
        {
          team: "Closing Team",
          shift: "Closing",
          label: "missed back prep lights once",
          count: 1,
          severity: "low",
          nudge: "Closing Team is close to a clean week with one missed lights check"
        },
        {
          team: "Kitchen AM",
          shift: "AM",
          label: "over-prepped proteins on slow mornings",
          count: 1,
          severity: "medium",
          nudge: "Kitchen AM can trim weekday prep by one tray"
        },
        {
          team: "Service AM",
          shift: "AM",
          label: "held display lighting through reset",
          count: 1,
          severity: "low",
          nudge: "Service AM can switch to low-power display mode sooner"
        }
      ],
      afterHoursActivity: [
        { day: "Tue", team: "Closing Team", shift: "Closing", device: "Kitchen lights", durationMinutes: 16, kwh: 3.2 },
        { day: "Wed", team: "Kitchen PM", shift: "PM", device: "Broth warmer", durationMinutes: 14, kwh: 2.8 },
        { day: "Fri", team: "Closing Team", shift: "Closing", device: "Dining area AC", durationMinutes: 10, kwh: 2.3 }
      ],
      menuProfiles: {
        "Nasi Lemak": { pattern: [28, 31, 33, 30, 29, 38, 40], factor: 1.01, defaultPrep: 34, holdback: 1, wasteKgPerUnit: 0.18, suggestedAction: "Forecast suggests lower lunch demand tomorrow." },
        "Chicken Rice": { pattern: [27, 28, 30, 29, 27, 35, 36], factor: 0.97, defaultPrep: 32, holdback: 2, wasteKgPerUnit: 0.19, suggestedAction: "Reduce rice batch size during weekday evenings." },
        "Curry Puff": { pattern: [18, 20, 19, 18, 17, 24, 25], factor: 1.05, defaultPrep: 25, holdback: 2, wasteKgPerUnit: 0.08, suggestedAction: "Prepare 20% less pastry on Tuesdays." },
        "Iced Latte": { pattern: [24, 26, 28, 27, 25, 31, 33], factor: 1.04, defaultPrep: 30, holdback: 1, wasteKgPerUnit: 0.12, suggestedAction: "Reduce dining area cooling by 1 deg C after 9 PM." },
        "Sandwich Set": { pattern: [15, 16, 17, 16, 15, 21, 22], factor: 1.03, defaultPrep: 20, holdback: 1, wasteKgPerUnit: 0.15, suggestedAction: "Prepare fewer sandwich sets for weekday evenings." }
      }
    }
  ];

  var restaurants = restaurantSeeds.map(function (restaurant) {
    var menuData = {};

    menuItems.forEach(function (item) {
      var profile = restaurant.menuProfiles[item];
      menuData[item] = {
        defaultPrep: profile.defaultPrep,
        holdback: profile.holdback,
        wasteKgPerUnit: profile.wasteKgPerUnit,
        suggestedAction: profile.suggestedAction,
        salesHistory: buildSeries(profile.pattern, 30, profile.factor, 1)
      };
    });

    return {
      id: restaurant.id,
      name: restaurant.name,
      location: restaurant.location,
      descriptor: restaurant.descriptor,
      closingHour: restaurant.closingHour,
      baseEnergy: restaurant.baseEnergy,
      baseFoodWaste: restaurant.baseFoodWaste,
      baseSavings: restaurant.baseSavings,
      benchmarkEnergy: restaurant.benchmarkEnergy,
      targetWaste: restaurant.targetWaste,
      actionCompletion: restaurant.actionCompletion,
      monthFactors: restaurant.monthFactors,
      energySeries: buildSeries(restaurant.energyPattern, 14, 1, 1),
      wasteSeries: buildSeries(restaurant.wastePattern, 14, 1, 0),
      deviceEvents: restaurant.deviceEvents,
      teamIncidents: restaurant.teamIncidents,
      afterHoursActivity: restaurant.afterHoursActivity,
      menuData: menuData
    };
  });

  var defaultUploads = {
    "kopi-satu": [
      { id: "demo-utility-kopi", kind: "Utility bill", name: "kopi-satu-utility-mar-2026.pdf", size: 248320, uploadedAt: "10:12 AM" },
      { id: "demo-sales-kopi", kind: "Sales CSV", name: "kopi-satu-sales-mar-2026.csv", size: 64210, uploadedAt: "10:13 AM" }
    ],
    "aneka-retail": [
      { id: "demo-utility-aneka", kind: "Utility bill", name: "aneka-retail-utility-mar-2026.pdf", size: 226100, uploadedAt: "11:02 AM" },
      { id: "demo-sales-aneka", kind: "Sales CSV", name: "aneka-retail-sales-mar-2026.csv", size: 58870, uploadedAt: "11:04 AM" }
    ],
    "dapur-rasa": [
      { id: "demo-utility-dapur", kind: "Utility bill", name: "dapur-rasa-utility-mar-2026.pdf", size: 204560, uploadedAt: "9:48 AM" },
      { id: "demo-sales-dapur", kind: "Sales CSV", name: "dapur-rasa-sales-mar-2026.csv", size: 51530, uploadedAt: "9:49 AM" }
    ]
  };

  window.EnergyLensData = {
    months: months,
    menuItems: menuItems,
    teamOrder: teamOrder,
    restaurants: restaurants,
    defaultUploads: defaultUploads,
    currentDateLabel: "06 Apr 2026"
  };
}());
