function validateUserBudget(rawBudgetInput) {
  let budgetNumber;
  let attempts = 0;
  let isValid = false;

  budgetNumber = Number(rawBudgetInput);

  do {
    attempts++;

    if (typeof budgetNumber === "number" && !isNaN(budgetNumber) && budgetNumber >= 10 && budgetNumber <= 5000) {
      isValid = true;
    } else {
      if (isNaN(budgetNumber) || budgetNumber < 10) {
        budgetNumber = 100;
      } else if (budgetNumber > 5000) {
        budgetNumber = 5000;
      }
      isValid = true;
    }
  } while (!isValid && attempts < 3);

  return budgetNumber;
}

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

function setCurrentUser(user) {
  if (user) {
    localStorage.setItem("currentUser", JSON.stringify(user));
  } else {
    localStorage.removeItem("currentUser");
  }
}

function logoutCurrentUser() {
  localStorage.removeItem("currentUser");
}

function authenticateOrRegisterUser(name, email, password, role = "customer") {
  const trimmedEmail = (email || "").trim().toLowerCase();
  const trimmedPassword = (password || "").trim();
  const trimmedName = (name || "").trim();

  if (!trimmedEmail || !trimmedEmail.includes("@")) {
    return { success: false, message: "Please enter a valid email address!" };
  }
  if (!trimmedPassword || trimmedPassword.length < 3) {
    return { success: false, message: "Password must be at least 3 characters long!" };
  }

  const users = typeof getStoredUsers === "function" ? getStoredUsers() : (typeof mockUsers !== "undefined" ? mockUsers : []);

  const existingUserIndex = users.findIndex(function (u) {
    return u.email && u.email.toLowerCase() === trimmedEmail;
  });

  if (existingUserIndex !== -1) {
    const existingUser = users[existingUserIndex];
    if (existingUser.password === trimmedPassword) {
      setCurrentUser(existingUser);
      return { success: true, user: existingUser, isNew: false };
    } else {
      return { success: false, message: "Incorrect password for this account. Please try again." };
    }
  } else {
    const displayName = trimmedName !== "" ? trimmedName : trimmedEmail.split("@")[0];
    const newUser = {
      name: displayName,
      email: trimmedEmail,
      password: trimmedPassword,
      role: role === "owner" ? "owner" : "customer"
    };

    users.push(newUser);
    if (typeof saveStoredUsers === "function") {
      saveStoredUsers(users);
    }

    setCurrentUser(newUser);
    return { success: true, user: newUser, isNew: true };
  }
}

function showAuthError(message, elementId = "error-message") {
  const errorDiv = document.getElementById(elementId);
  if (errorDiv) {
    errorDiv.textContent = message;
    errorDiv.classList.add("visible");
  } else {
    alert(message);
  }
}

function hideAuthError(elementId = "error-message") {
  const errorDiv = document.getElementById(elementId);
  if (errorDiv) {
    errorDiv.classList.remove("visible");
    errorDiv.textContent = "";
  }
}

