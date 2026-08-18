/* ==========================================================================
   js/filters.js
   Topic Coverage:
   - Higher-Order Functions (.filter(), .sort(), .reduce())
   - Default Parameter (function filterRestaurants(vibe, budget = 500))
   - Rest Parameter Helper (function logActiveFilters(...filters))
   - while Loop ("load more matches until 5 found")
   - sessionStorage API (writing/reading current filter state)
   ========================================================================== */

/**
 * Rest parameter helper function to log active filters
 * Demonstrates: Rest Parameters (...filters)
 * @param  {...any} filters 
 */
function logActiveFilters(...filters) {
  console.log("🔍 Active Filters Applied:", filters.join(" | "));
}

/**
 * Filters restaurant dataset based on vibe and max budget
 * Demonstrates: Default Parameters (budget = 500) and Higher-Order Function (.filter())
 * 
 * @param {string} vibe - selected food vibe
 * @param {number} budget - max budget limit (defaults to 500)
 * @param {Array} dataset - restaurant array
 * @returns {Array} filtered restaurants
 */
function filterRestaurants(vibe = "all", budget = 500, dataset = restaurantData) {
  // Log active filters using rest parameters helper
  logActiveFilters(`Vibe: ${vibe}`, `Max Budget: $${budget}`);

  // Higher-Order Function: .filter()
  return dataset.filter(function (restaurant) {
    const matchesVibe = (vibe === "all" || vibe === "" || restaurant.vibe === vibe);
    const matchesBudget = (restaurant.budget <= budget);
    return matchesVibe && matchesBudget;
  });
}

/**
 * Sorts array of restaurants by selected key
 * Demonstrates: Higher-Order Function (.sort())
 * 
 * @param {Array} list 
 * @param {string} sortBy - 'rating', 'budget-asc', 'budget-desc'
 * @returns {Array} sorted copy
 */
function sortRestaurants(list, sortBy = "rating") {
  // Create shallow copy before sorting
  const sorted = list.slice();

  sorted.sort(function (a, b) {
    if (sortBy === "rating") {
      return b.rating - a.rating; // Descending rating
    } else if (sortBy === "budget-asc") {
      return a.budget - b.budget; // Ascending price
    } else if (sortBy === "budget-desc") {
      return b.budget - a.budget; // Descending price
    }
    return 0;
  });

  return sorted;
}

/**
 * Counts total matching restaurants using .reduce()
 * Demonstrates: Higher-Order Function (.reduce())
 * 
 * @param {Array} list 
 * @returns {number} count of total matches
 */
function countMatchingRestaurants(list) {
  return list.reduce(function (accumulator, currentItem) {
    return accumulator + 1;
  }, 0);
}

/**
 * Calculates total average budget across a restaurant list using .reduce()
 * Demonstrates: Higher-Order Function (.reduce())
 * 
 * @param {Array} list 
 * @returns {number} average budget
 */
function calculateAverageBudget(list) {
  if (list.length === 0) return 0;

  const totalSum = list.reduce(function (total, item) {
    return total + item.budget;
  }, 0);

  return Math.round(totalSum / list.length);
}

/**
 * Loads matches until limit of 5 is found using a while loop
 * Demonstrates: while Loop
 * 
 * @param {Array} dataset 
 * @param {string} vibe 
 * @param {number} maxBudget 
 * @param {number} limit - default 5
 * @returns {Array} capped list of matches
 */
function loadMatchesUntilLimit(dataset, vibe = "all", maxBudget = 500, limit = 5) {
  const matches = [];
  let index = 0;

  // while loop implementing "load more matches until 5 found or dataset ends"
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

/**
 * Save current active filters to sessionStorage (separate from persistent localStorage)
 * @param {string} vibe 
 * @param {number} budget 
 */
function saveFiltersToSession(vibe, budget) {
  const sessionFilterState = {
    vibe: vibe,
    budget: budget,
    timestamp: new Date().getTime()
  };
  sessionStorage.setItem("restaurant_finder_filters", JSON.stringify(sessionFilterState));
}

/**
 * Retrieve current filters from sessionStorage
 * @returns {object|null}
 */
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
