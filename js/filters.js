function logActiveFilters(...filters) {
  console.log("🔍 Active Filters Applied:", filters.join(" | "));
}

function filterRestaurants(vibe = "all", budget = 500, dataset = restaurantData) {
  logActiveFilters(`Vibe: ${vibe}`, `Max Budget: $${budget}`);

  return dataset.filter(function (restaurant) {
    const matchesVibe = (vibe === "all" || vibe === "" || restaurant.vibe === vibe);
    const matchesBudget = (restaurant.budget <= budget);
    return matchesVibe && matchesBudget;
  });
}

function sortRestaurants(list, sortBy = "rating") {
  const sorted = list.slice();

  sorted.sort(function (a, b) {
    if (sortBy === "rating") {
      return b.rating - a.rating;
    } else if (sortBy === "budget-asc") {
      return a.budget - b.budget;
    } else if (sortBy === "budget-desc") {
      return b.budget - a.budget;
    }
    return 0;
  });

  return sorted;
}

function countMatchingRestaurants(list) {
  return list.reduce(function (accumulator, currentItem) {
    return accumulator + 1;
  }, 0);
}

function calculateAverageBudget(list) {
  if (list.length === 0) return 0;

  const totalSum = list.reduce(function (total, item) {
    return total + item.budget;
  }, 0);

  return Math.round(totalSum / list.length);
}

function loadMatchesUntilLimit(dataset, vibe = "all", maxBudget = 500, limit = 5) {
  const matches = [];
  let index = 0;

  while (matches.length < limit && index < dataset.length) {
    const current = dataset[index];
    const isVibeMatch = (vibe === "all" || current.vibe === vibe);
    const isBudgetMatch = (current.budget <= maxBudget);

    if (isVibeMatch && isBudgetMatch) {
      matches.push(current);
    }
    index++;
  }

  return matches;
}

function saveFiltersToSession(vibe, budget) {
  const sessionFilterState = {
    vibe: vibe,
    budget: budget,
    timestamp: new Date().getTime()
  };
  sessionStorage.setItem("restaurant_finder_filters", JSON.stringify(sessionFilterState));
}

function getFiltersFromSession() {
  const data = sessionStorage.getItem("restaurant_finder_filters");
  if (data) {
    try {
      return JSON.parse(data);
    } catch (e) {
      return null;
    }
  }
  return null;
}
