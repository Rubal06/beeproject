/* ==========================================================================
   js/auth.js
   Topic Coverage:
   - Login Form Handling & preventDefault()
   - Variables (let, const)
   - Data Types (String, Number, Boolean)
   - Type Conversion (string -> number for budget)
   - Comparison & Logical Operators (===, !==, >, <, &&, ||)
   - Conditional Statements (if, else if, else)
   - Form Validation with Error Messages
   - do-while Loop (re-prompting/validating budget input at least once)
   ========================================================================== */

/**
 * Validates user budget input using a do-while loop to ensure valid positive number.
 * @param {string|number} rawBudgetInput 
 * @returns {number} valid numerical budget
 */
function validateUserBudget(rawBudgetInput) {
  let budgetNumber;
  let attempts = 0;
  let isValid = false;

  // Type conversion: string -> number using Number()
  budgetNumber = Number(rawBudgetInput);

  // do-while loop executing at least once to validate/sanitize budget
  do {
    attempts++;

    // Comparison and Logical Operators check
    if (typeof budgetNumber === "number" && !isNaN(budgetNumber) && budgetNumber >= 10 && budgetNumber <= 5000) {
      isValid = true;
    } else {
      // Fallback or correction attempt if invalid
      if (isNaN(budgetNumber) || budgetNumber < 10) {
        budgetNumber = 100; // default safe fallback
      } else if (budgetNumber > 5000) {
        budgetNumber = 5000;
      }
      isValid = true; // resolved after clamp
    }
  } while (!isValid && attempts < 3);

  return budgetNumber;
}

/**
 * Form submit handler for login page
 * Demonstrates preventDefault(), Form Validation, Type Conversion, and localStorage
 */
function handleLoginFormSubmit(event) {
  // Prevent default form browser submission refresh
  event.preventDefault();

  const usernameInput = document.getElementById("username");
  const budgetInput = document.getElementById("budget-input");
  const errorDiv = document.getElementById("error-message");

  // Read values (Strings)
  const rawUsername = usernameInput.value.trim();
  const rawBudget = budgetInput.value;

  // Read selected vibe radio
  const vibeRadio = document.querySelector('input[name="vibe"]:checked');
  const selectedVibe = vibeRadio ? vibeRadio.value : "all";

  // Reset error state
  if (errorDiv) {
    errorDiv.classList.remove("visible");
    errorDiv.textContent = "";
  }

  // Form Validation using Conditional Statements & Logical Operators
  if (rawUsername === "" || rawUsername.length < 2) {
    showAuthError("Username must be at least 2 characters long!");
    return;
  }

  if (rawBudget === "" || isNaN(Number(rawBudget))) {
    showAuthError("Please enter a valid numerical budget!");
    return;
  }

  // Type Conversion: String -> Number via helper function with do-while loop
  const numericBudget = validateUserBudget(rawBudget);

  if (numericBudget < 10 || numericBudget > 5000) {
    showAuthError("Budget must be between $10 and $5,000 per meal!");
    return;
  }

  // Construct User Session Object
  const userSession = {
    username: rawUsername,
    budget: numericBudget,
    vibe: selectedVibe,
    isLoggedIn: true,
    favorites: []
  };

  // Save to localStorage (persistent session)
  localStorage.setItem("restaurant_finder_user", JSON.stringify(userSession));

  // Save active filter preference to sessionStorage
  if (typeof saveFiltersToSession === "function") {
    saveFiltersToSession(selectedVibe, numericBudget);
  }
}

/**
 * Display authentication error message
 */
function showAuthError(message) {
  const errorDiv = document.getElementById("error-message");
  if (errorDiv) {
    errorDiv.textContent = message;
    errorDiv.classList.add("visible");
  } else {
    alert(message);
  }
}

/**
 * Checks current logged in user state
 * @returns {object|null}
 */
function getCurrentUser() {
  const storedUser = localStorage.getItem("restaurant_finder_user");
  if (storedUser) {
    try {
      return JSON.parse(storedUser);
    } catch (e) {
      return null;
    }
  }
  return null;
}

/**
 * Logout current user and redirect to login page
 */
function logoutUser() {
  localStorage.removeItem("restaurant_finder_user");
  sessionStorage.removeItem("restaurant_finder_filters");
  window.location.href = "index.html";
}
