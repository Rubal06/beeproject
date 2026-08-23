/* ==========================================================================
   js/auth.js
   Topic Coverage:
   - Dual-Role Authentication & Session Simulation (Customer & Restaurant Owner)
   - Login / Signup Logic with Array Methods (.find(), .findIndex(), .push())
   - Form Validation with Conditional Statements & Error Messages
   - Persistent Session Management with localStorage & JSON
   - Data Types & Type Conversion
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
 * Checks current logged in user state from localStorage
 * Returns the currentUser object if authenticated, or null
 * @returns {object|null}
 */
function getCurrentUser() {
  const storedUser = localStorage.getItem("currentUser");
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
 * Saves current user session to localStorage
 * @param {object|null} user 
 */
function setCurrentUser(user) {
  if (user) {
    localStorage.setItem("currentUser", JSON.stringify(user));
  } else {
    localStorage.removeItem("currentUser");
  }
}

/**
 * Logs out current user and clears session from localStorage
 */
function logoutCurrentUser() {
  localStorage.removeItem("currentUser");
}

/**
 * Authenticates an existing user or signs up a new user into the users array.
 * If user exists: validates password matches.
 * If user does not exist: creates new user object and push()es it into the users array.
 * 
 * @param {string} name 
 * @param {string} email 
 * @param {string} password 
 * @param {string} role - 'customer' or 'owner'
 * @returns {object} result object { success: boolean, user?: object, message?: string, isNew?: boolean }
 */
function authenticateOrRegisterUser(name, email, password, role = "customer") {
  const trimmedEmail = (email || "").trim().toLowerCase();
  const trimmedPassword = (password || "").trim();
  const trimmedName = (name || "").trim();

  // Basic Form Validation using Conditionals
  if (!trimmedEmail || !trimmedEmail.includes("@")) {
    return { success: false, message: "Please enter a valid email address!" };
  }
  if (!trimmedPassword || trimmedPassword.length < 3) {
    return { success: false, message: "Password must be at least 3 characters long!" };
  }

  // Load registered users array from storage (or mock fallback)
  const users = typeof getStoredUsers === "function" ? getStoredUsers() : (typeof mockUsers !== "undefined" ? mockUsers : []);

  // Check if user email already exists in array using findIndex
  const existingUserIndex = users.findIndex(function (u) {
    return u.email && u.email.toLowerCase() === trimmedEmail;
  });

  if (existingUserIndex !== -1) {
    // Existing user found -> validate password
    const existingUser = users[existingUserIndex];
    if (existingUser.password === trimmedPassword) {
      // Password match -> Successful Login
      setCurrentUser(existingUser);
      return { success: true, user: existingUser, isNew: false };
    } else {
      // Password mismatch
      return { success: false, message: "Incorrect password for this account. Please try again." };
    }
  } else {
    // New user -> Sign Up flow
    const displayName = trimmedName !== "" ? trimmedName : trimmedEmail.split("@")[0];
    const newUser = {
      name: displayName,
      email: trimmedEmail,
      password: trimmedPassword, // NOTE: Plaintext for simulation only
      role: role === "owner" ? "owner" : "customer"
    };

    // Array push() method for registration
    users.push(newUser);
    if (typeof saveStoredUsers === "function") {
      saveStoredUsers(users);
    }

    // Save active session
    setCurrentUser(newUser);
    return { success: true, user: newUser, isNew: true };
  }
}

/**
 * Display authentication error message inside a specified error container
 * @param {string} message 
 * @param {string} elementId 
 */
function showAuthError(message, elementId = "error-message") {
  const errorDiv = document.getElementById(elementId);
  if (errorDiv) {
    errorDiv.textContent = message;
    errorDiv.classList.add("visible");
  } else {
    alert(message);
  }
}

/**
 * Hide authentication error message
 * @param {string} elementId 
 */
function hideAuthError(elementId = "error-message") {
  const errorDiv = document.getElementById(elementId);
  if (errorDiv) {
    errorDiv.classList.remove("visible");
    errorDiv.textContent = "";
  }
}

