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
      id: "minato-yakitori",
      name: "Minato Yakitori",
      location: "Shah Alam",
      descriptor: "Yakitori grill concept with mixed dine-in and takeaway demand",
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
    "minato-yakitori": [
      { id: "demo-utility-minato", kind: "Utility bill", name: "minato-yakitori-utility-mar-2026.pdf", size: 226100, uploadedAt: "11:02 AM" },
      { id: "demo-sales-minato", kind: "Sales CSV", name: "minato-yakitori-sales-mar-2026.csv", size: 58870, uploadedAt: "11:04 AM" }
    ]
  };

  window.EnergyLensData = {
    months: months,
    menuItems: menuItems,
    teamOrder: teamOrder,
    restaurants: restaurants,
    defaultUploads: defaultUploads,
    currentDateLabel: "07 Apr 2026"
  };
}());
