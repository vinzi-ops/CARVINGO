/* ============================================================
   DOM REFERENCES — matched exactly to HTML ids
============================================================ */
const modalOverlay  = document.getElementById("modalOverlay");   // The dark backdrop behind the modal
const modalClose    = document.getElementById("modalClose");      // The × close button inside the modal
const loginPanel    = document.getElementById("loginPanel");      // The login form container div
const signupPanel   = document.getElementById("signupPanel");     // The signup form container div
const successPanel  = document.getElementById("successPanel");    // The success message container div
const openLogin     = document.getElementById("openLogin");       // Navbar "Login" button
const openSignup    = document.getElementById("openSignup");      // Navbar "Sign Up" button
const openOrder     = document.getElementById("openOrder");       // "Order Now" CTA button
const loginBtn      = document.getElementById("loginBtn");        // Submit button inside login form
const signupBtn     = document.getElementById("signupBtn");       // Submit button inside signup form
const successClose  = document.getElementById("successClose");    // Close button on success panel
const toSignup      = document.getElementById("toSignup");        // "Don't have an account? Sign up" link
const toLogin       = document.getElementById("toLogin");         // "Already have an account? Login" link

/* ============================================================
   SESSION STATE — in-memory auth tracking
   isLoggedIn   : true once the user has successfully signed up or logged in
   registeredEmail : stores the email used during signup so login can match it
============================================================ */
let isLoggedIn      = false;  // Tracks whether the user is currently authenticated
let registeredEmail = "";     // Stores the email entered at signup for login validation

/* ============================================================
   HIDE LOGIN BUTTON HELPER
   Called after any successful auth (signup or login).
   Hides both the "Login" and "Sign Up" nav buttons so they
   don't appear again once the user is already logged in.
============================================================ */
function hideAuthButtons() {
  if (openLogin)  openLogin.style.display  = "none";  // Remove Login button from view
  if (openSignup) openSignup.style.display = "none";  // Remove Sign Up button from view
}

/* ============================================================
   MODAL — open / close / panel switching
============================================================ */
function openModal(panel) {
  showPanel(panel);                              // Switch to the requested panel (login/signup/success)
  modalOverlay.classList.add("active");          // Make the backdrop + modal visible
  document.body.style.overflow = "hidden";       // Prevent page scrolling while modal is open
}

function closeModal() {
  modalOverlay.classList.remove("active");       // Hide the backdrop + modal
  document.body.style.overflow = "";             // Restore normal page scroll
  clearAllErrors();                              // Wipe all validation error messages on close
}

function showPanel(panel) {
  // Hide every panel first, then reveal only the requested one
  [loginPanel, signupPanel, successPanel].forEach(p => p.classList.add("hidden")); // Hide all three panels
  panel.classList.remove("hidden");              // Show only the target panel
}

/* ---- Trigger buttons (navbar) ---- */
openLogin.addEventListener("click",  () => openModal(loginPanel));   // Navbar Login → open login modal
openSignup.addEventListener("click", () => openModal(signupPanel));  // Navbar Sign Up → open signup modal

/* BUG 4 FIX: Check login state before deciding which panel to open */
openOrder.addEventListener("click", () => {
  if (isLoggedIn) {
    // User already logged in → scroll to the order section instead of showing auth modal
    const orderSection = document.getElementById("orderSection"); // Target the order section on the page
    if (orderSection) {
      orderSection.scrollIntoView({ behavior: "smooth" });        // Smooth scroll down to order section
    }
  } else {
    // Not logged in → require signup first before ordering
    openModal(signupPanel);
  }
});

modalClose.addEventListener("click",   closeModal);  // × button closes the modal
successClose.addEventListener("click", closeModal);  // Success panel close button also closes modal

/* Close on backdrop click — only fires if the click lands directly on the overlay, not inside the modal */
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();   // Clicking the dark area (not the modal card) closes it
});

/* Close on Escape key — accessibility-friendly keyboard dismissal */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();          // Pressing Escape at any time closes the modal
});

/* BUG 3 FIX: Use openModal() instead of showPanel() so the overlay "active" class
   and body overflow stay in sync when switching between login and signup panels */
toSignup.addEventListener("click", (e) => {
  e.preventDefault();                            // Stop the <a> tag from navigating
  clearAllErrors();                              // Clear any errors from the previous panel
  openModal(signupPanel);                        // Switch to signup form
});

toLogin.addEventListener("click", (e) => {
  e.preventDefault();                            // Stop the <a> tag from navigating
  clearAllErrors();                              // Clear any errors from the previous panel
  openModal(loginPanel);                         // Switch to login form
});

/* ============================================================
   VALIDATION HELPERS
============================================================ */
function showError(inputEl, errEl, msg) {
  inputEl.classList.add("error");   // Add red-border CSS class to the input field
  errEl.textContent = msg;          // Display the error message text below the input
}

function clearError(inputEl, errEl) {
  inputEl.classList.remove("error"); // Remove red-border CSS class from the input
  errEl.textContent = "";            // Erase the error message text
}

/* BUG 1 + BUG 2 FIX — clearAllErrors:
   Problem was that document.getElementById calls were returning null
   when clearAllErrors ran before the DOM was fully parsed, causing
   silent failures (TypeError on .classList / .textContent of null).
   FIX: Every element is null-checked with `if (el)` before touching it,
   so missing elements are safely skipped instead of crashing. */
function clearAllErrors() {
  // List of all input field ids across both login and signup forms
  const inputIds = ["loginEmail", "loginPass", "signupName", "signupEmail", "signupPass"];

  // List of all error <span> ids that display validation messages
  const errorIds = ["loginEmailErr", "loginPassErr", "signupNameErr", "signupEmailErr", "signupPassErr"];

  inputIds.forEach(id => {
    const el = document.getElementById(id); // Look up the input element by id
    if (el) el.classList.remove("error");   // Only touch it if it actually exists (null-guard)
  });

  errorIds.forEach(id => {
    const el = document.getElementById(id); // Look up the error span by id
    if (el) el.textContent = "";            // Clear text only if the element exists (null-guard)
  });
}

function isValidEmail(email) {
  // Regex: at least one non-whitespace/@ char, then @, then domain, then .extension
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); // Returns true if email format is valid
}

/* ============================================================
   LOGIN
   NEW: Email entered here must match the email used at signup
        (stored in registeredEmail). If no account exists yet,
        the user is redirected to signup instead.
============================================================ */
loginBtn.addEventListener("click", () => {
  const emailEl = document.getElementById("loginEmail");    // Login email input field
  const passEl  = document.getElementById("loginPass");     // Login password input field
  const emailEr = document.getElementById("loginEmailErr"); // Error span below email field
  const passEr  = document.getElementById("loginPassErr");  // Error span below password field

  // Guard: if any form element is missing from the HTML, log a warning and stop
  if (!emailEl || !passEl || !emailEr || !passEr) {
    console.warn("Login form elements not found — check your HTML ids.");
    return;
  }

  let valid = true;                       // Assume valid until a check fails
  clearError(emailEl, emailEr);           // Reset email field error state before re-validating
  clearError(passEl,  passEr);            // Reset password field error state before re-validating

  // --- Email validation ---
  if (!emailEl.value.trim()) {
    showError(emailEl, emailEr, "Email is required");        // Empty field check
    valid = false;
  } else if (!isValidEmail(emailEl.value.trim())) {
    showError(emailEl, emailEr, "Enter a valid email address"); // Format check
    valid = false;
  } else if (registeredEmail && emailEl.value.trim().toLowerCase() !== registeredEmail.toLowerCase()) 
    {                                                           // NEW — Email-match check: login email must equal the email used at signup
    showError(emailEl, emailEr, "Email does not match your registered account");
    valid = false;
  }

  // --- Password validation ---
  if (!passEl.value) {
    showError(passEl, passEr, "Password is required");       // Empty password check
    valid = false;
  }

  // --- No registered account yet — send to signup ---

  if (!registeredEmail && emailEl.value.trim()) {
                                                               // User is trying to log in but has never signed up in this session
    showError(emailEl, emailEr, "No account found. Please sign up first.");
    openModal(signupPanel);  // Redirect to the signup panel automatically
    return;
  }

  if (valid) {
    isLoggedIn = true;                           // Mark session as authenticated
    hideAuthButtons();                           // NEW — Hide Login + Sign Up buttons from navbar
    document.getElementById("successTitle").textContent = "Welcome back!";              // Success heading
    document.getElementById("successMsg").textContent   = "You are now logged in to FoodApp."; // Success body
    showPanel(successPanel);                     // Switch modal to the success confirmation panel
  }
});

/* ============================================================
   SIGN UP
   NEW: Saves the email to registeredEmail so login can verify it.
        Stores the password to registeredPass for future match.
============================================================ */
signupBtn.addEventListener("click", () => {
  const nameEl  = document.getElementById("signupName");     // Signup name input field
  const emailEl = document.getElementById("signupEmail");    // Signup email input field
  const passEl  = document.getElementById("signupPass");     // Signup password input field
  const nameEr  = document.getElementById("signupNameErr");  // Error span for name field
  const emailEr = document.getElementById("signupEmailErr"); // Error span for email field
  const passEr  = document.getElementById("signupPassErr");  // Error span for password field

                                                             // Guard: if any form element is missing from HTML, log and stop
  if (!nameEl || !emailEl || !passEl || !nameEr || !emailEr || !passEr) {
    console.warn("Signup form elements not found — check your HTML ids.");
    return;
  }

  let valid = true;                                            // Assume valid until a check fails
  clearError(nameEl,  nameEr);                                // Reset name field error state
  clearError(emailEl, emailEr);                              // Reset email field error state
  clearError(passEl,  passEr);                              // Reset password field error state

  // --- Name validation ---
  if (!nameEl.value.trim()) {
    showError(nameEl, nameEr, "Name is required");           // Name cannot be empty
    valid = false;
  }

  // --- Email validation ---
  if (!emailEl.value.trim()) {
    showError(emailEl, emailEr, "Email is required");        // Email cannot be empty
    valid = false;
  } else if (!isValidEmail(emailEl.value.trim())) {
    showError(emailEl, emailEr, "Enter a valid email address"); // Must be a proper email format
    valid = false;
  }

  // --- Password validation ---
  if (!passEl.value) {
    showError(passEl, passEr, "Password is required");       // Password cannot be empty
    valid = false;
  } else if (passEl.value.length < 6) {
    showError(passEl, passEr, "Password must be at least 6 characters"); // Minimum length check
    valid = false;
  }

  if (valid) {
    // NEW — Save credentials for login matching
    registeredEmail = emailEl.value.trim();  // Store email so login can verify it later
    registeredPass  = passEl.value;          // Store password for future login matching

    isLoggedIn = true;                       // Mark session as authenticated immediately after signup
    hideAuthButtons();                       // NEW — Hide Login + Sign Up buttons from navbar

    const name = nameEl.value.trim().split(" ")[0];  // Extract first name from full name for greeting
    document.getElementById("successTitle").textContent = `Welcome, ${name}!`;                    // Personalised heading
    document.getElementById("successMsg").textContent   = "Your account has been created. Start ordering!"; // Success body
    showPanel(successPanel);                 // Switch modal to the success confirmation panel
  }
});

/* ============================================================
   ENTER KEY SUPPORT — pressing Enter in any field submits the form
============================================================ */
["loginEmail", "loginPass"].forEach(id => {
  const el = document.getElementById(id);  // Look up each login input by id
  if (el) el.addEventListener("keydown", (e) => { if (e.key === "Enter") loginBtn.click(); }); // Enter → click Login button
});

["signupName", "signupEmail", "signupPass"].forEach(id => {
  const el = document.getElementById(id);  // Look up each signup input by id
  if (el) el.addEventListener("keydown", (e) => { if (e.key === "Enter") signupBtn.click(); }); // Enter → click Signup button
});

/* ============================================================
   SEARCH BAR
============================================================ */
const searchInput       = document.getElementById("searchInput");        // The text input for search
const searchBtn         = document.getElementById("searchBtn");          // The search icon/button
const searchSuggestions = document.getElementById("searchSuggestions");  // The dropdown suggestions container

// Static list of searchable items shown as autocomplete suggestions
const menuItems = [
  { name: "Coffee",        emoji: "☕" },
  { name: "Tea",           emoji: "🍵" },
  { name: "Parotta",       emoji: "🫓" },
  { name: "Veg Meals",     emoji: "🥗" },
  { name: "Non-Veg Meals", emoji: "🍗" },
  { name: "Noodles",       emoji: "🍜" },
  { name: "Fried Rice",    emoji: "🍚" },
  { name: "Biriyani",      emoji: "🍛" },
  { name: "Dosa",          emoji: "🥞" },
  { name: "Chennai",       emoji: "📍" },
  { name: "Mumbai",        emoji: "📍" },
  { name: "Bangalore",     emoji: "📍" },
  { name: "Delhi",         emoji: "📍" },
  { name: "Hyderabad",     emoji: "📍" },
  { name: "Madurai",       emoji: "📍" },
];

function renderSuggestions(query) {
  const q = query.trim().toLowerCase();             // Normalise query to lowercase for case-insensitive matching
  if (!q) {
    searchSuggestions.classList.remove("visible"); // Hide suggestions if the query is empty
    searchSuggestions.innerHTML = "";              // Clear any leftover suggestion HTML
    return;
  }

                                                  // Filter items whose name contains the typed query string
  const matches = menuItems.filter(item => item.name.toLowerCase().includes(q));

  if (matches.length === 0) {
                                                 // Show a "no results" message if nothing matches
    searchSuggestions.innerHTML = `<div class="no-results">No results for "${query}"</div>`;
  } else {
                                                // Build HTML for each matching item as a clickable suggestion row
    searchSuggestions.innerHTML = matches.map(item =>
      `<div class="suggestion-item" data-name="${item.name}">
        <span>${item.emoji}</span>${item.name}
       </div>`
    ).join("");

                                               // Attach click listener to each suggestion — clicking fills the search input
    searchSuggestions.querySelectorAll(".suggestion-item").forEach(el => {
      el.addEventListener("click", () => {
        searchInput.value = el.dataset.name;               // Put the clicked item name into the input
        searchSuggestions.classList.remove("visible");     // Hide the dropdown
        searchSuggestions.innerHTML = "";                  // Clear suggestion HTML
        searchInput.focus();                               // Return focus to the search input
      });
    });
  }

  searchSuggestions.classList.add("visible"); // Show the dropdown panel
}

searchInput.addEventListener("input", () => renderSuggestions(searchInput.value)); // Re-render on every keystroke

searchBtn.addEventListener("click", () => {
  renderSuggestions(searchInput.value);                                            // Render on button click
  if (searchInput.value.trim()) searchSuggestions.classList.add("visible");        // Show dropdown if query not empty
});

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter")  renderSuggestions(searchInput.value);                    // Enter re-triggers search render
  if (e.key === "Escape") {
    searchSuggestions.classList.remove("visible");  // Escape hides the dropdown
    searchSuggestions.innerHTML = "";               // Clear suggestion HTML
  }
});

// Clicking anywhere outside the search bar hides the suggestions dropdown
document.addEventListener("click", (e) => {
  if (!e.target.closest("#searchbarWrap") && !e.target.closest("#searchSuggestions")) {
    searchSuggestions.classList.remove("visible"); // Hide dropdown on outside click
    searchSuggestions.innerHTML = "";              // Clear suggestion HTML
  }
});

/* ============================================================
   PAGE 3 — ORDER YOUR FEAST
   Wrapped in an IIFE to keep p3 variables out of global scope
============================================================ */
(function () {

  // Full menu data with id, name, emoji fallback, image filename, price, and category
  var p3Items = [
    { id: 1, name: "Coffee",        emoji: "☕", img: "coffee.png",      price: 60,  cat: "beverage" },
    { id: 2, name: "Tea",           emoji: "🍵", img: "Tea.png",         price: 30,  cat: "beverage" },
    { id: 3, name: "Parotta",       emoji: "🫓", img: "Parotta.png",     price: 50,  cat: "veg"      },
    { id: 4, name: "Veg Meals",     emoji: "🥗", img: "Vegmeals.png",    price: 120, cat: "veg"      },
    { id: 5, name: "Non-Veg Meals", emoji: "🍗", img: "Nonvegmeals.png", price: 180, cat: "nonveg"   },
    { id: 6, name: "Noodles",       emoji: "🍜", img: "Noddles.png",     price: 100, cat: "veg"      },
    { id: 7, name: "Fried Rice",    emoji: "🍚", img: "Friedrice.png",   price: 110, cat: "veg"      },
    { id: 8, name: "Biriyani",      emoji: "🍛", img: "Biriyani.png",    price: 200, cat: "nonveg"   },
    { id: 9, name: "Dosa",          emoji: "🥞", img: "Dosa.png",        price: 70,  cat: "veg"      },
  ];

  var p3TagLabel = { beverage: "Beverage", veg: "Veg", nonveg: "Non-Veg" }; // Human-readable category labels for UI badges
  var p3Cart     = {};   // Tracks { itemId: quantity } for items added to cart
  var p3Filter   = "all"; // Current active category filter; "all" shows everything

  var grid        = document.getElementById("p3Grid");        // The card grid container
  var cartBar     = document.getElementById("p3CartBar");     // The sticky bottom cart summary bar
  var cartCount   = document.getElementById("p3CartCount");   // Span showing total item count in cart
  var cartTotal   = document.getElementById("p3CartTotal");   // Span showing total price in cart
  var checkoutBtn = document.getElementById("p3CheckoutBtn"); // The "Checkout" button in cart bar

  // Guard: if page 3 elements don't exist, exit IIFE — this page may not be rendered
  if (!grid || !cartBar || !cartCount || !cartTotal || !checkoutBtn) return;

  function p3Render() {
    grid.innerHTML = ""; // Clear current grid before re-rendering updated state

    p3Items.forEach(function (item) {
      var qty    = p3Cart[item.id] || 0;  // Get current quantity for this item (0 if not in cart)
      var hidden = (p3Filter !== "all" && item.cat !== p3Filter) ? " p3-card--hidden" : ""; // Hide if category doesn't match filter

      // Build image with emoji fallback — if img fails to load, show emoji div instead
      var visual = '<img class="p3-img" src="' + item.img + '" alt="' + item.name + '" '
                 + 'onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">'
                 + '<div class="p3-emoji" style="display:none">' + item.emoji + '</div>';

      var control;
      if (qty === 0) {
        // Item not in cart → show "Add to cart" button
        control = '<button class="p3-add-btn" data-id="' + item.id + '" data-delta="1">Add to cart</button>';
      } else {
        // Item already in cart → show − / count / + stepper control
        control = '<div class="p3-qty">'
                + '<button class="p3-qty-btn" data-id="' + item.id + '" data-delta="-1">&#8722;</button>' // Minus button
                + '<span class="p3-qty-num">' + qty + '</span>'                                           // Current qty
                + '<button class="p3-qty-btn" data-id="' + item.id + '" data-delta="1">&#43;</button>'   // Plus button
                + '</div>';
      }

      var card       = document.createElement("div"); // Create a new card div element
      card.className = "p3-card" + hidden;             // Apply hidden class if filtered out
      card.innerHTML = visual
                     + '<div class="p3-name">' + item.name + '</div>'                           // Item name label
                     + '<span class="p3-tag p3-tag--' + item.cat + '">' + p3TagLabel[item.cat] + '</span>' // Category badge
                     + '<div class="p3-price">&#8377;' + item.price + '</div>'                  // Price in Rupees
                     + control;                                                                  // Add/stepper control
      grid.appendChild(card); // Insert the fully built card into the grid
    });

    p3UpdateCart(); // Refresh the cart bar totals after re-rendering
  }

  function p3UpdateCart() {
    var ids   = Object.keys(p3Cart);  // Get array of all item ids currently in cart
    var count = ids.reduce(function (s, k) { return s + p3Cart[k]; }, 0); // Sum all quantities
    var total = ids.reduce(function (s, k) {
      var it = p3Items.find(function (i) { return i.id == k; }); // Find item details by id
      return s + (p3Cart[k] * it.price);  // Add (qty × price) for each cart item
    }, 0);

    if (count === 0) {
      cartBar.classList.add("p3-cartbar--hidden"); // Hide cart bar if cart is empty
    } else {
      cartBar.classList.remove("p3-cartbar--hidden"); // Show cart bar when items are present
      cartCount.textContent = count;                  // Update item count display
      cartTotal.innerHTML   = "<strong>&#8377;" + total + "</strong>"; // Update total price display
    }
  }

  // Delegated click handler for all Add / + / − buttons inside the grid
  grid.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-id]"); // Find the nearest ancestor with a data-id attribute
    if (!btn) return;                        // Ignore clicks outside a button
    var id    = parseInt(btn.dataset.id,    10); // Parse item id from data attribute
    var delta = parseInt(btn.dataset.delta, 10); // Parse delta (+1 or -1) from data attribute
    p3Cart[id] = (p3Cart[id] || 0) + delta;     // Add delta to current quantity (default 0)
    if (p3Cart[id] <= 0) delete p3Cart[id];      // Remove item from cart object if quantity drops to 0
    p3Render();  // Re-render the grid and cart bar to reflect the updated cart
  });

  // Category filter buttons — clicking one highlights it and filters the grid
  document.querySelectorAll(".p3-fbt").forEach(function (btn) {
    btn.addEventListener("click", function () {
      p3Filter = btn.dataset.filter;  // Update the active filter to this button's category
      document.querySelectorAll(".p3-fbt").forEach(function (b) {
        b.classList.remove("p3-fbt--active"); // Remove active highlight from all filter buttons
      });
      btn.classList.add("p3-fbt--active"); // Add active highlight to the clicked button
      p3Render();  // Re-render grid with the new filter applied
    });
  });

  // Checkout button — requires login; shows order summary if logged in
  checkoutBtn.addEventListener("click", function () {
    if (!isLoggedIn) {
      openModal(loginPanel); // Not logged in → redirect to login modal
      return;
    }

    var ids     = Object.keys(p3Cart); // Get all item ids in cart
    var summary = ids.map(function (k) {
      var it = p3Items.find(function (i) { return i.id == k; }); // Look up item details
      return p3Cart[k] + "x " + it.name; // Format as "2x Biriyani"
    }).join(", "); // Comma-join all items into one summary string

    var total = ids.reduce(function (s, k) {
      var it = p3Items.find(function (i) { return i.id == k; }); // Look up item for price
      return s + (p3Cart[k] * it.price); // Running total of cart value
    }, 0);

    alert("Order Summary:\n" + summary + "\n\nTotal: \u20B9" + total
        + "\n\n(Connect this to your backend to proceed with checkout!)"); // Show order summary alert
  });

  p3Render(); // Initial render of the order grid when the page loads

})();
/* ============================================================
   END OF SCRIPT
============================================================ */