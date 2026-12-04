/*
  Windward Road Primary School Portal - 143 Windward Rd, Kingston, Jamaica
  CIT2011 Web Programming - Group Assignment
  Joel Bailey, 2403157, Friday 7-9
  [Member 2-5: add name, ID#, lab day/time]
  File: js/portal.js

  HOW THIS FILE IS ORGANISED (read it top to bottom)
    1. Settings        - names of the saved lists, school lists, tuition
    2. Saving data     - functions that read and write localStorage
    3. Sample data     - the students, teachers and grades loaded on first visit
    4. Logging in      - login, logout and "who is signed in?"
    5. Small helpers   - tiny functions used by many pages
    6. Page guard      - sends visitors without the right role to login.html
    7. Shared parts    - menu button, school figures, notices, footer year
    8. Pages           - one section per page (login, contact, about, ...)
    9. Start-up        - works out which page is open and runs its section

  RULES USED IN THIS FILE
    - Only simple if / else and for loops (no ? : shortcuts).
    - Each job has its own function with a plain-English name.
    - Event handlers are named functions, not functions written inline.
    - Load this ONE file at the end of <body> on every page.
*/


/* =====================================================================
   1. SETTINGS
   ===================================================================== */

// The names under which each list is saved in the browser (localStorage)
var DB_KEYS = {
  users: "wrps_users",
  students: "wrps_students",
  teachers: "wrps_teachers",
  subjects: "wrps_subjects",
  grades: "wrps_grades",
  ledger: "wrps_ledger",
  notices: "wrps_notices",
  transactions: "wrps_transactions",
  messages: "wrps_messages",
  seeded: "wrps_seeded"
};

// The name used to remember who is signed in (sessionStorage)
var SESSION_KEY = "wrps_session";

// The name used to remember the subject and cohort a teacher picked
var SELECTION_KEY = "wrps_selection";

// Lists used in dropdown boxes
var COHORTS = ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6"];
var SEMESTERS = ["Semester 1", "Semester 2"];

// Tuition given to every newly registered student (Jamaican dollars)
var DEFAULT_TUITION = 15000;

// The page each type of user is sent to after logging in
var ROLE_HOME = {
  admin: "admin/dashboard.html",
  teacher: "teacher/subjects.html",
  viewer: "viewer/search.html"
};


/* =====================================================================
   2. SAVING DATA
   Everything the site remembers is stored as a list in localStorage.
   ===================================================================== */

// Get a saved list. If nothing is saved yet, give back the "fallback" value.
function getData(key, fallback) {
  var saved = localStorage.getItem(key);
  if (saved === null) {
    return fallback;
  }
  try {
    return JSON.parse(saved);
  } catch (error) {
    console.error("Could not read " + key, error);
    return fallback;
  }
}

// Save a list (or any value) under a key
function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Add one record to the end of a saved list
function addRecord(key, record) {
  var list = getData(key, []);
  list.push(record);
  saveData(key, list);
}

// Remove every record where record[field] equals value.
// Example: removeRecords(DB_KEYS.students, "id", "S003")
function removeRecords(key, field, value) {
  var oldList = getData(key, []);
  var newList = [];
  for (var i = 0; i < oldList.length; i++) {
    if (oldList[i][field] !== value) {
      newList.push(oldList[i]);
    }
  }
  saveData(key, newList);
}

// Replace the first record where record[field] equals value
function replaceRecord(key, field, value, newRecord) {
  var list = getData(key, []);
  for (var i = 0; i < list.length; i++) {
    if (list[i][field] === value) {
      list[i] = newRecord;
      break;
    }
  }
  saveData(key, list);
}

// Remove one student's grade for one subject
function removeGrade(studentId, subject) {
  var oldList = getData(DB_KEYS.grades, []);
  var newList = [];
  for (var i = 0; i < oldList.length; i++) {
    var isThisGrade = oldList[i].studentId === studentId && oldList[i].subject === subject;
    if (!isThisGrade) {
      newList.push(oldList[i]);
    }
  }
  saveData(DB_KEYS.grades, newList);
}

// Wipe everything and load the sample data again (handy while testing).
// You can run resetData() in the browser console.
function resetData() {
  localStorage.removeItem(DB_KEYS.users);
  localStorage.removeItem(DB_KEYS.students);
  localStorage.removeItem(DB_KEYS.teachers);
  localStorage.removeItem(DB_KEYS.subjects);
  localStorage.removeItem(DB_KEYS.grades);
  localStorage.removeItem(DB_KEYS.ledger);
  localStorage.removeItem(DB_KEYS.notices);
  localStorage.removeItem(DB_KEYS.transactions);
  localStorage.removeItem(DB_KEYS.messages);
  localStorage.removeItem(DB_KEYS.seeded);
  loadSampleData();
}

/*
  Fee status rule used everywhere:
    Paid        = nothing left to pay
    Pending     = some money paid, some still owed
    Outstanding = nothing paid yet
*/
function getFeeStatus(record) {
  var balance = record.tuition - record.paid;
  if (balance <= 0) {
    return "Paid";
  }
  if (record.paid > 0) {
    return "Pending";
  }
  return "Outstanding";
}


/* =====================================================================
   3. SAMPLE DATA
   Loaded only on the first visit so every page has something to show.
   ===================================================================== */

function loadSampleData() {
  // Already loaded before? Then do nothing.
  if (localStorage.getItem(DB_KEYS.seeded) === "yes") {
    return;
  }

  // Sample logins (plain text passwords are fine for this mock project only)
  saveData(DB_KEYS.users, [
    { username: "admin",   password: "Admin@123", role: "admin",   name: "School Administrator" },
    { username: "teacher", password: "Teach@123", role: "teacher", name: "Mrs. Amanda Brown", teacherId: "T01" },
    { username: "viewer",  password: "View@123",  role: "viewer",  name: "Authorized Viewer" }
  ]);

  saveData(DB_KEYS.subjects, [
    "Mathematics", "English Language", "Science",
    "Social Studies", "Civics", "Religious Education"
  ]);

  // Teachers and the subjects each one teaches
  saveData(DB_KEYS.teachers, [
    { id: "T01", name: "Mrs. Amanda Brown",   subjects: ["Mathematics", "Science"] },
    { id: "T02", name: "Mr. Daniel Williams", subjects: ["English Language", "Civics"] },
    { id: "T03", name: "Mrs. Sophia Campbell", subjects: ["Social Studies", "Religious Education"] },
    { id: "T04", name: "Mr. Michael Johnson", subjects: ["Mathematics", "English Language"] },
    { id: "T05", name: "Mrs. Rachel Thompson", subjects: ["Science", "Social Studies"] }
  ]);

  // Students (cohort = grade level, semester = current term)
  saveData(DB_KEYS.students, [
    { id: "S001", name: "Student One",   cohort: "Grade 4", semester: "Semester 1", guardian: "Guardian One" },
    { id: "S002", name: "Student Two",   cohort: "Grade 4", semester: "Semester 1", guardian: "Guardian Two" },
    { id: "S003", name: "Student Three", cohort: "Grade 5", semester: "Semester 1", guardian: "Guardian Three" },
    { id: "S004", name: "Student Four",  cohort: "Grade 5", semester: "Semester 1", guardian: "Guardian Four" },
    { id: "S005", name: "Student Five",  cohort: "Grade 6", semester: "Semester 1", guardian: "Guardian Five" },
    { id: "S006", name: "Student Six",   cohort: "Grade 6", semester: "Semester 1", guardian: "Guardian Six" }
  ]);

  // Grades: one record per student per subject (score out of 100)
  saveData(DB_KEYS.grades, [
    { studentId: "S001", subject: "Mathematics",      score: 78 },
    { studentId: "S001", subject: "English Language", score: 84 },
    { studentId: "S002", subject: "Mathematics",      score: 65 },
    { studentId: "S003", subject: "Science",          score: 91 },
    { studentId: "S005", subject: "Civics",           score: 72 }
  ]);

  // Fees in Jamaican dollars (JMD)
  saveData(DB_KEYS.ledger, [
    { studentId: "S001", tuition: 15000, paid: 15000 },
    { studentId: "S002", tuition: 15000, paid: 7500 },
    { studentId: "S003", tuition: 15000, paid: 0 },
    { studentId: "S004", tuition: 15000, paid: 15000 },
    { studentId: "S005", tuition: 15000, paid: 5000 },
    { studentId: "S006", tuition: 15000, paid: 0 }
  ]);

  saveData(DB_KEYS.notices, [
    { date: "2026-11-23", text: "Report cards for this term will be generated through the portal once all grades are entered." },
    { date: "2026-11-16", text: "Parents and guardians can check fee balances with the school office." },
    { date: "2026-11-09", text: "Teachers: please enter all assessment grades before the end of term." }
  ]);

  localStorage.setItem(DB_KEYS.seeded, "yes");
}

// Run once every time a page loads (does nothing after the first visit)
loadSampleData();


/* =====================================================================
   4. LOGGING IN
   The signed-in user is remembered in sessionStorage, so it is forgotten
   when the browser tab is closed.
   ===================================================================== */

// Check a username and password. Returns the user, or null if wrong.
function loginUser(username, password) {
  var users = getData(DB_KEYS.users, []);
  var cleanName = String(username).trim().toLowerCase();

  for (var i = 0; i < users.length; i++) {
    var user = users[i];
    if (user.username === cleanName && user.password === password) {
      var session = {
        username: user.username,
        role: user.role,
        name: user.name,
        teacherId: user.teacherId || null
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return session;
    }
  }
  return null;
}

// Who is signed in right now? Returns the user, or null if nobody.
function getCurrentUser() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY));
  } catch (error) {
    return null;
  }
}

function logoutUser() {
  sessionStorage.removeItem(SESSION_KEY);
}

// The home page for a role (for example "admin/dashboard.html")
function homePageFor(role) {
  if (ROLE_HOME[role]) {
    return ROLE_HOME[role];
  }
  return "index.html";
}

// Is the signed-in user allowed on this page?
// allowedRoles is a list like ["admin"]. rootPath is "" or "../".
// If not allowed, the visitor is sent to login.html and null is returned.
function requireRole(allowedRoles, rootPath) {
  var user = getCurrentUser();
  if (user === null || allowedRoles.indexOf(user.role) === -1) {
    window.location.href = rootPath + "login.html";
    return null;
  }
  return user;
}

// The folder prefix used by the log out link (set by updateNavLink)
var navRootPath = "";

// Runs when the "Log out" link is clicked
function handleLogoutClick(event) {
  event.preventDefault();
  logoutUser();
  window.location.href = navRootPath + "index.html";
}

// When someone is signed in, turn the "Log in" link into "Log out (name)"
function updateNavLink(linkId, rootPath) {
  var link = document.getElementById(linkId);
  var user = getCurrentUser();
  if (!link || user === null) {
    return;
  }
  navRootPath = rootPath;
  link.textContent = "Log out (" + user.username + ")";
  link.setAttribute("href", "#");
  link.addEventListener("click", handleLogoutClick);
}


/* =====================================================================
   5. SMALL HELPERS
   Tiny functions that many pages use.
   ===================================================================== */

// Make text safe to place inside HTML (stops "<" and "&" breaking the page)
function escapeHtml(text) {
  var result = String(text);
  result = result.split("&").join("&amp;");
  result = result.split("<").join("&lt;");
  result = result.split(">").join("&gt;");
  result = result.split('"').join("&quot;");
  result = result.split("'").join("&#39;");
  return result;
}

// 15000 becomes "J$15,000"
function formatMoney(amount) {
  return "J$" + Number(amount).toLocaleString("en-JM", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// Show a message in the box with id="flash". type is "ok" or "error".
function showMessage(message, type) {
  var box = document.getElementById("flash");
  if (!box) {
    return;
  }
  if (type === undefined) {
    type = "ok";
  }
  box.className = "flash flash-" + type;
  box.textContent = message;
  box.hidden = false;
}

// Fill a <select> dropdown. items can be plain text or { value, label }.
function fillSelect(select, items, placeholder) {
  select.innerHTML = "";

  if (placeholder !== undefined) {
    var firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = placeholder;
    select.appendChild(firstOption);
  }

  for (var i = 0; i < items.length; i++) {
    var option = document.createElement("option");
    if (typeof items[i] === "string") {
      option.value = items[i];
      option.textContent = items[i];
    } else {
      option.value = items[i].value;
      option.textContent = items[i].label;
    }
    select.appendChild(option);
  }
}

// Work out the next id, for example "S007" after "S006"
function nextId(prefix, list) {
  var highest = 0;
  for (var i = 0; i < list.length; i++) {
    var number = parseInt(String(list[i].id).replace(prefix, ""), 10);
    if (number > highest) {
      highest = number;
    }
  }
  var text = String(highest + 1);
  while (text.length < 3) {
    text = "0" + text;
  }
  return prefix + text;
}

// A coloured label for a fee status
function feeBadge(status) {
  return '<span class="badge badge-' + status.toLowerCase() + '">' + status + "</span>";
}

// Find one student by id (null if not found)
function findStudent(id) {
  var list = getData(DB_KEYS.students, []);
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      return list[i];
    }
  }
  return null;
}

// Find one student's fee record (null if not found)
function findLedger(studentId) {
  var list = getData(DB_KEYS.ledger, []);
  for (var i = 0; i < list.length; i++) {
    if (list[i].studentId === studentId) {
      return list[i];
    }
  }
  return null;
}

// All the grade records for one student
function gradesFor(studentId) {
  var all = getData(DB_KEYS.grades, []);
  var mine = [];
  for (var i = 0; i < all.length; i++) {
    if (all[i].studentId === studentId) {
      mine.push(all[i]);
    }
  }
  return mine;
}

// The average score of a list of grade records (null if the list is empty)
function averageOf(records) {
  if (records.length === 0) {
    return null;
  }
  var total = 0;
  for (var i = 0; i < records.length; i++) {
    total = total + records[i].score;
  }
  return total / records.length;
}

// Grading scale: A 80+, B 70-79, C 60-69, D 50-59, F below 50
function letterFor(score) {
  if (score >= 80) { return "A"; }
  if (score >= 70) { return "B"; }
  if (score >= 60) { return "C"; }
  if (score >= 50) { return "D"; }
  return "F";
}

// A short comment that goes with a score
function remarkFor(score) {
  if (score >= 80) { return "Excellent"; }
  if (score >= 70) { return "Very good"; }
  if (score >= 60) { return "Good"; }
  if (score >= 50) { return "Fair"; }
  return "Needs support";
}

// Put text into the element with the given id (if the page has it)
function setText(id, value) {
  var element = document.getElementById(id);
  if (element) {
    element.textContent = value;
  }
}

// "2026-11-23" becomes "November 23, 2026"
function formatDate(isoString) {
  var date = new Date(isoString + "T00:00:00");
  return date.toLocaleDateString("en-JM", { year: "numeric", month: "long", day: "numeric" });
}

// Print the page (used by the Print buttons)
function printPage() {
  window.print();
}

// Which page is open? Returns the file name without ".html" (for example "ledger")
function getPageName() {
  var file = window.location.pathname.split("/").pop();
  if (file === "") {
    file = "index.html";
  }
  return file.replace(".html", "");
}

// Pages inside the admin, teacher or viewer folders need "../" to reach the
// site's top folder. Pages outside them use "".
function getRootPath() {
  var path = window.location.pathname;
  if (path.indexOf("/admin/") !== -1) { return "../"; }
  if (path.indexOf("/teacher/") !== -1) { return "../"; }
  if (path.indexOf("/viewer/") !== -1) { return "../"; }
  return "";
}


/* =====================================================================
   6. PAGE GUARD
   A page can say who may open it with <body data-roles="admin,teacher">.
   Anyone else is sent to the login page.
   ===================================================================== */

var guardFailed = false;

function checkPageGuard() {
  var roles = document.body.getAttribute("data-roles");
  if (!roles) {
    return;   // no roles listed, so anyone may open this page
  }
  var rootPath = document.body.getAttribute("data-root");
  if (!rootPath) {
    rootPath = "";
  }
  var user = requireRole(roles.split(","), rootPath);
  if (user === null) {
    guardFailed = true;
  }
}

checkPageGuard();


/* =====================================================================
   7. SHARED PARTS
   Used on every page: menu button, figures, notices, footer year, nav.
   ===================================================================== */

// ----- Mobile menu button -----

function toggleMenu() {
  var button = document.getElementById("menuToggle");
  var nav = document.getElementById("mainNav");
  var isOpen = nav.classList.toggle("open");
  button.setAttribute("aria-expanded", String(isOpen));
}

// Pressing Escape closes the menu
function closeMenuOnEscape(event) {
  var button = document.getElementById("menuToggle");
  var nav = document.getElementById("mainNav");
  if (event.key === "Escape" && nav.classList.contains("open")) {
    nav.classList.remove("open");
    button.setAttribute("aria-expanded", "false");
    button.focus();
  }
}

function setupMenuToggle() {
  var button = document.getElementById("menuToggle");
  var nav = document.getElementById("mainNav");
  if (!button || !nav) {
    return;   // this page has no menu button
  }
  button.addEventListener("click", toggleMenu);
  document.addEventListener("keydown", closeMenuOnEscape);
}

// ----- "At a glance" numbers on the home page -----

function showStats() {
  var students = getData(DB_KEYS.students, []);
  var teachers = getData(DB_KEYS.teachers, []);
  var subjects = getData(DB_KEYS.subjects, []);
  var ledger = getData(DB_KEYS.ledger, []);

  // What percent of students have paid in full?
  var paidCount = 0;
  for (var i = 0; i < ledger.length; i++) {
    if (getFeeStatus(ledger[i]) === "Paid") {
      paidCount = paidCount + 1;
    }
  }
  var paidPercent = 0;
  if (ledger.length > 0) {
    paidPercent = Math.round((paidCount / ledger.length) * 100);
  }

  setText("statStudents", students.length);
  setText("statTeachers", teachers.length);
  setText("statSubjects", subjects.length);
  setText("statPaid", paidPercent + "%");
}

// ----- School notices on the home page -----

function showNotices() {
  var list = document.getElementById("noticeList");
  if (!list) {
    return;   // this page has no notice list
  }

  var notices = getData(DB_KEYS.notices, []);
  list.innerHTML = "";

  if (notices.length === 0) {
    var emptyItem = document.createElement("li");
    emptyItem.textContent = "No notices right now.";
    list.appendChild(emptyItem);
    return;
  }

  for (var i = 0; i < notices.length; i++) {
    var item = document.createElement("li");

    var dateSpan = document.createElement("span");
    dateSpan.className = "notice-date";
    dateSpan.textContent = formatDate(notices[i].date);

    var textSpan = document.createElement("span");
    textSpan.textContent = notices[i].text;

    item.appendChild(dateSpan);
    item.appendChild(textSpan);
    list.appendChild(item);
  }
}

// ----- Footer year -----

function setFooterYear() {
  setText("year", new Date().getFullYear());
}

// ----- Menu links -----

// Mark the menu link for the page that is open
function markCurrentNavLink() {
  var here = window.location.pathname.split("/").pop();
  if (here === "") {
    here = "index.html";
  }
  var links = document.querySelectorAll(".main-nav a");
  for (var i = 0; i < links.length; i++) {
    var target = (links[i].getAttribute("href") || "").split("/").pop();
    if (target === here) {
      links[i].setAttribute("aria-current", "page");
    }
  }
}

// When signed in, make sure the menu has a link to the user's own dashboard
function addDashboardLink() {
  var user = getCurrentUser();
  var list = document.querySelector(".main-nav ul");
  if (user === null || !list) {
    return;
  }

  var root = document.body.getAttribute("data-root");
  if (!root) {
    root = "";
  }
  var target = root + homePageFor(user.role);

  // Already in the menu? Then there is nothing to add.
  var links = list.querySelectorAll("a");
  for (var i = 0; i < links.length; i++) {
    if (links[i].getAttribute("href") === target) {
      return;
    }
  }

  var item = document.createElement("li");
  var link = document.createElement("a");
  link.href = target;
  link.textContent = "My dashboard";
  item.appendChild(link);
  list.insertBefore(item, list.firstChild);
}


/* =====================================================================
   8. PAGES
   Each page has a "setup" function (runs once when the page opens)
   followed by the smaller functions it uses.
   ===================================================================== */


/* ---------------------------------------------------------------------
   8a. LOGIN PAGE (login.html)
   --------------------------------------------------------------------- */

function setupLoginPage() {
  var hint = document.getElementById("roleHint");

  // The home page cards link here with ?role=admin (or teacher or viewer)
  var params = new URLSearchParams(window.location.search);
  var labels = { admin: "an administrator", teacher: "a teacher", viewer: "an authorized viewer" };
  var wantedRole = params.get("role");
  if (labels[wantedRole]) {
    hint.textContent = "Logging in as " + labels[wantedRole] + ".";
    hint.hidden = false;
  }

  // Already signed in? Show a link back to the dashboard.
  var current = getCurrentUser();
  if (current !== null) {
    showMessage("You are signed in as " + current.username + ". Open your dashboard from the link below or log out first.", "ok");
    var link = document.createElement("a");
    link.href = homePageFor(current.role);
    link.textContent = "Go to my dashboard";
    document.getElementById("flash").appendChild(document.createElement("br"));
    document.getElementById("flash").appendChild(link);
  }

  document.getElementById("loginForm").addEventListener("submit", handleLoginSubmit);
}

// Runs when the login form is submitted
function handleLoginSubmit(event) {
  event.preventDefault();

  var userBox = document.getElementById("username");
  var passBox = document.getElementById("password");

  // Clear old error messages
  document.getElementById("usernameError").textContent = "";
  document.getElementById("passwordError").textContent = "";
  userBox.classList.remove("invalid");
  passBox.classList.remove("invalid");

  // Check both boxes are filled in
  var allFilledIn = true;
  if (userBox.value.trim() === "") {
    document.getElementById("usernameError").textContent = "Enter your username.";
    userBox.classList.add("invalid");
    allFilledIn = false;
  }
  if (passBox.value === "") {
    document.getElementById("passwordError").textContent = "Enter your password.";
    passBox.classList.add("invalid");
    allFilledIn = false;
  }
  if (!allFilledIn) {
    return;
  }

  // Check the username and password
  var user = loginUser(userBox.value, passBox.value);
  if (user === null) {
    showMessage("That username and password do not match. Check them and try again.", "error");
    passBox.value = "";
    passBox.focus();
    return;
  }
  window.location.href = homePageFor(user.role);
}


/* ---------------------------------------------------------------------
   8b. CONTACT PAGE (contact.html)
   The HTML says what each box needs (required, pattern, minlength...).
   This code reads the browser's validity check and shows a clear message
   under the box.
   --------------------------------------------------------------------- */

var FIELD_NAMES = ["fullName", "email", "phone", "topic", "message"];

var FIELD_MESSAGES = {
  fullName: { valueMissing: "Enter your full name.", tooShort: "Use at least 2 characters.", patternMismatch: "Use letters, spaces, apostrophes, full stops or hyphens only." },
  email: { valueMissing: "Enter your email address.", typeMismatch: "Use a format like name@example.com.", patternMismatch: "Use a format like name@example.com." },
  phone: { patternMismatch: "Use a Jamaican number such as 876-555-1234." },
  topic: { valueMissing: "Choose a reason for contacting us." },
  message: { valueMissing: "Write your message.", tooShort: "Write at least 10 characters." }
};

function setupContactPage() {
  var form = document.getElementById("contactForm");

  document.getElementById("message").addEventListener("input", updateCharacterCounter);

  // Check each box when the user leaves it
  for (var i = 0; i < FIELD_NAMES.length; i++) {
    form.elements[FIELD_NAMES[i]].addEventListener("blur", handleFieldBlur);
  }

  form.addEventListener("reset", handleContactReset);
  form.addEventListener("submit", handleContactSubmit);
}

function updateCharacterCounter() {
  var messageBox = document.getElementById("message");
  document.getElementById("counter").textContent = messageBox.value.length;
}

// Runs when the user leaves a box
function handleFieldBlur(event) {
  checkField(event.target);
}

// Runs when "Clear form" is pressed
function handleContactReset() {
  var form = document.getElementById("contactForm");
  document.getElementById("counter").textContent = "0";
  for (var i = 0; i < FIELD_NAMES.length; i++) {
    clearFieldError(form.elements[FIELD_NAMES[i]]);
  }
  document.getElementById("flash").hidden = true;
}

// Runs when "Send message" is pressed
function handleContactSubmit(event) {
  event.preventDefault();
  var form = document.getElementById("contactForm");

  // Check every box. Remember the first one that is wrong.
  var firstBad = null;
  for (var i = 0; i < FIELD_NAMES.length; i++) {
    var field = form.elements[FIELD_NAMES[i]];
    var isGood = checkField(field);
    if (!isGood && firstBad === null) {
      firstBad = field;
    }
  }
  if (firstBad !== null) {
    showMessage("Fix the highlighted fields and send again.", "error");
    firstBad.focus();
    return;
  }

  // Everything is fine, so save the message for the administrator
  addRecord(DB_KEYS.messages, {
    id: "M" + Date.now(),
    date: new Date().toISOString(),
    name: form.elements.fullName.value.trim(),
    email: form.elements.email.value.trim(),
    phone: form.elements.phone.value.trim(),
    topic: form.elements.topic.value,
    message: form.elements.message.value.trim()
  });
  form.reset();
  showMessage("Message sent. The school office will reply by email.", "ok");
}

// Returns true when the box is fine. Otherwise shows a message and returns false.
function checkField(field) {
  if (field.validity.valid) {
    clearFieldError(field);
    return true;
  }

  // Find the message that matches what is wrong
  var rules = FIELD_MESSAGES[field.name];
  var text = "Check this field.";
  for (var problem in rules) {
    if (field.validity[problem]) {
      text = rules[problem];
      break;
    }
  }
  document.getElementById(field.name + "Error").textContent = text;
  field.classList.add("invalid");
  return false;
}

function clearFieldError(field) {
  document.getElementById(field.name + "Error").textContent = "";
  field.classList.remove("invalid");
}


/* ---------------------------------------------------------------------
   8c. ABOUT PAGE (about.html)
   about.html already has its achievements and teacher table written in
   the HTML, so this only fills them from saved data if they are empty.
   --------------------------------------------------------------------- */

var ACHIEVEMENTS = [
  "Add a milestone here, for example a national exam result or competition win.",
  "Add a sports or arts achievement here.",
  "Add a community or service award here."
];

function setupAboutPage() {
  var list = document.getElementById("achievementList");
  if (list) {
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var item = document.createElement("li");
      item.textContent = ACHIEVEMENTS[i];
      list.appendChild(item);
    }
  }

  var body = document.getElementById("teacherRows");
  var filterBox = document.getElementById("staffFilter");
  if (!body || !filterBox || body.children.length > 0) {
    return;   // the table is already written in the HTML
  }
  drawTeachers("");
  filterBox.addEventListener("input", handleStaffFilter);
}

function handleStaffFilter() {
  drawTeachers(document.getElementById("staffFilter").value);
}

// Show the teachers whose name or subjects contain the search text
function drawTeachers(query) {
  var body = document.getElementById("teacherRows");
  var needle = query.trim().toLowerCase();
  var teachers = getData(DB_KEYS.teachers, []);
  var html = "";

  for (var i = 0; i < teachers.length; i++) {
    var t = teachers[i];
    var nameMatches = t.name.toLowerCase().indexOf(needle) !== -1;
    var subjectMatches = t.subjects.join(" ").toLowerCase().indexOf(needle) !== -1;
    if (nameMatches || subjectMatches) {
      html = html + "<tr><td>" + escapeHtml(t.name) + "</td><td>" + escapeHtml(t.subjects.join(", ")) + "</td></tr>";
    }
  }

  if (html === "") {
    html = '<tr><td colspan="2">No teachers match that search.</td></tr>';
  }
  body.innerHTML = html;
}


/* ---------------------------------------------------------------------
   8d. STUDENT REGISTRY (admin/students.html)
   Register, edit and delete students.
   --------------------------------------------------------------------- */

// The id of the student being edited (null = registering a new student)
var editingId = null;

function setupStudentsPage() {
  fillSelect(document.getElementById("sCohort"), COHORTS, "Choose a cohort");
  fillSelect(document.getElementById("sSemester"), SEMESTERS, "Choose a semester");
  fillSelect(document.getElementById("fCohort"), COHORTS, "All cohorts");
  fillSelect(document.getElementById("fSemester"), SEMESTERS, "All semesters");

  document.getElementById("studentForm").addEventListener("submit", saveStudent);
  document.getElementById("cancelBtn").addEventListener("click", resetStudentForm);
  document.getElementById("fCohort").addEventListener("change", drawStudents);
  document.getElementById("fSemester").addEventListener("change", drawStudents);
  document.getElementById("studentRows").addEventListener("click", handleStudentRowClick);

  drawStudents();
}

// Runs when the form is submitted: check the boxes, then add or update
function saveStudent(event) {
  event.preventDefault();

  var boxIds = ["sName", "sGuardian", "sCohort", "sSemester"];
  var errorText = {
    sName: "Enter the student's name using letters only (at least 2).",
    sGuardian: "Enter the parent or guardian's name using letters only.",
    sCohort: "Choose a cohort.",
    sSemester: "Choose a semester."
  };

  // Check each box. Remember the first one that is wrong.
  var firstBad = null;
  for (var i = 0; i < boxIds.length; i++) {
    var id = boxIds[i];
    var box = document.getElementById(id);
    var errorBox = document.getElementById(id + "Error");
    if (box.validity.valid) {
      errorBox.textContent = "";
      box.classList.remove("invalid");
    } else {
      errorBox.textContent = errorText[id];
      box.classList.add("invalid");
      if (firstBad === null) {
        firstBad = box;
      }
    }
  }
  if (firstBad !== null) {
    firstBad.focus();
    return;
  }

  var students = getData(DB_KEYS.students, []);
  var record = {
    id: editingId,
    name: document.getElementById("sName").value.trim(),
    guardian: document.getElementById("sGuardian").value.trim(),
    cohort: document.getElementById("sCohort").value,
    semester: document.getElementById("sSemester").value
  };

  if (editingId === null) {
    // New student: give an id and start a fee record
    record.id = nextId("S", students);
    addRecord(DB_KEYS.students, record);
    addRecord(DB_KEYS.ledger, { studentId: record.id, tuition: DEFAULT_TUITION, paid: 0 });
    showMessage(record.name + " registered with ID " + record.id + ".", "ok");
  } else {
    // Existing student: replace the old record
    replaceRecord(DB_KEYS.students, "id", editingId, record);
    showMessage(record.name + " updated.", "ok");
  }
  resetStudentForm();
  drawStudents();
}

// Put the form back to "Register a student" mode
function resetStudentForm() {
  editingId = null;
  document.getElementById("studentForm").reset();
  document.getElementById("formTitle").textContent = "Register a student";
  document.getElementById("saveBtn").textContent = "Register student";
  document.getElementById("cancelBtn").hidden = true;

  var boxIds = ["sName", "sGuardian", "sCohort", "sSemester"];
  for (var i = 0; i < boxIds.length; i++) {
    document.getElementById(boxIds[i] + "Error").textContent = "";
    document.getElementById(boxIds[i]).classList.remove("invalid");
  }
}

// Draw the table of students, using the cohort and semester filters
function drawStudents() {
  var cohort = document.getElementById("fCohort").value;
  var semester = document.getElementById("fSemester").value;
  var all = getData(DB_KEYS.students, []);

  var html = "";
  var shownCount = 0;
  for (var i = 0; i < all.length; i++) {
    var s = all[i];
    var cohortOk = cohort === "" || s.cohort === cohort;
    var semesterOk = semester === "" || s.semester === semester;
    if (cohortOk && semesterOk) {
      shownCount = shownCount + 1;
      html = html + "<tr><td>" + escapeHtml(s.id) + "</td><td>" + escapeHtml(s.name) + "</td><td>" + escapeHtml(s.cohort) +
        "</td><td>" + escapeHtml(s.semester) + "</td><td>" + escapeHtml(s.guardian) + "</td>" +
        '<td><div class="row-actions">' +
        '<button type="button" class="btn btn-small btn-secondary" data-edit="' + escapeHtml(s.id) + '">Edit</button>' +
        '<button type="button" class="btn btn-small btn-danger" data-delete="' + escapeHtml(s.id) + '">Delete</button>' +
        "</div></td></tr>";
    }
  }

  document.getElementById("countText").textContent = "Showing " + shownCount + " of " + all.length + " students.";
  if (shownCount === 0) {
    html = '<tr><td colspan="6">No students match. Register one above or change the filters.</td></tr>';
  }
  document.getElementById("studentRows").innerHTML = html;
}

// One click handler for the whole table handles every Edit and Delete button
function handleStudentRowClick(event) {
  var editId = event.target.getAttribute("data-edit");
  var deleteId = event.target.getAttribute("data-delete");

  if (editId) {
    startEditingStudent(editId);
  }
  if (deleteId) {
    deleteStudent(deleteId);
  }
}

// Fill the form with the student's details so they can be changed
function startEditingStudent(id) {
  var s = findStudent(id);
  editingId = s.id;
  document.getElementById("sName").value = s.name;
  document.getElementById("sGuardian").value = s.guardian;
  document.getElementById("sCohort").value = s.cohort;
  document.getElementById("sSemester").value = s.semester;
  document.getElementById("formTitle").textContent = "Update " + s.name;
  document.getElementById("saveBtn").textContent = "Save changes";
  document.getElementById("cancelBtn").hidden = false;
  document.getElementById("sName").focus();
}

// Delete a student and everything saved about them
function deleteStudent(id) {
  var target = findStudent(id);
  var sure = window.confirm("Delete " + target.name + "? Their grades and fee record are removed too.");
  if (!sure) {
    return;
  }
  removeRecords(DB_KEYS.students, "id", id);
  removeRecords(DB_KEYS.grades, "studentId", id);
  removeRecords(DB_KEYS.ledger, "studentId", id);
  removeRecords(DB_KEYS.transactions, "studentId", id);
  if (editingId === id) {
    resetStudentForm();
  }
  showMessage(target.name + " was deleted.", "ok");
  drawStudents();
}


/* ---------------------------------------------------------------------
   8e. GRADE ENTRY TABLE
   Shared by the admin grades page and the teacher grade entry page.
   drawGradeForm() shows one row per student with a score box.
   --------------------------------------------------------------------- */

// What the table is currently showing (set by drawGradeForm)
var gradeFormArea = null;
var gradeFormSubject = "";
var gradeFormCohort = "";

// Find a student's saved score for a subject (null if none)
function findScore(grades, studentId, subject) {
  for (var i = 0; i < grades.length; i++) {
    if (grades[i].studentId === studentId && grades[i].subject === subject) {
      return grades[i].score;
    }
  }
  return null;
}

// Draw the table for one subject and one cohort
function drawGradeForm(container, subject, cohort) {
  gradeFormArea = container;
  gradeFormSubject = subject;
  gradeFormCohort = cohort;

  // Collect the students in this cohort
  var allStudents = getData(DB_KEYS.students, []);
  var students = [];
  for (var i = 0; i < allStudents.length; i++) {
    if (allStudents[i].cohort === cohort) {
      students.push(allStudents[i]);
    }
  }
  if (students.length === 0) {
    container.innerHTML = "<p>No students are registered in " + escapeHtml(cohort) + " yet.</p>";
    return;
  }

  // Build one table row per student
  var grades = getData(DB_KEYS.grades, []);
  var rows = "";
  for (var j = 0; j < students.length; j++) {
    var s = students[j];
    var score = findScore(grades, s.id, subject);
    var savedText = "Not graded";
    var inputValue = "";
    if (score !== null) {
      savedText = score;
      inputValue = score;
    }
    rows = rows + "<tr><td>" + escapeHtml(s.id) + "</td><td>" + escapeHtml(s.name) + "</td>" +
      "<td>" + savedText + "</td>" +
      '<td><input type="number" min="0" max="100" step="0.5" data-score="' + escapeHtml(s.id) + '"' +
      ' value="' + inputValue + '" aria-label="Score for ' + escapeHtml(s.name) + '"></td>' +
      '<td><button type="button" class="btn btn-small btn-secondary" data-clear="' + escapeHtml(s.id) + '">Clear</button></td></tr>';
  }

  container.innerHTML = "<h3>" + escapeHtml(subject) + ", " + escapeHtml(cohort) + "</h3>" +
    '<div class="table-wrap"><table><thead><tr><th scope="col">ID</th><th scope="col">Student</th>' +
    '<th scope="col">Saved score</th><th scope="col">New score (0-100)</th><th scope="col">Remove</th></tr></thead>' +
    "<tbody>" + rows + "</tbody></table></div>" +
    '<div class="form-actions"><button type="button" class="btn btn-primary" id="saveGrades">Save all scores</button></div>';

  document.getElementById("saveGrades").onclick = saveGradeForm;
  container.onclick = handleGradeFormClick;
}

// Runs when a "Clear" button is clicked: remove that student's saved score
function handleGradeFormClick(event) {
  var studentId = event.target.getAttribute("data-clear");
  if (!studentId) {
    return;
  }
  removeGrade(studentId, gradeFormSubject);
  showMessage("Score cleared for " + findStudent(studentId).name + ".", "ok");
  drawGradeForm(gradeFormArea, gradeFormSubject, gradeFormCohort);
}

// Runs when "Save all scores" is clicked.
// Check every box first, then save all the valid scores together.
function saveGradeForm() {
  var inputs = gradeFormArea.querySelectorAll("input[data-score]");
  var newScores = [];
  var badCount = 0;

  for (var i = 0; i < inputs.length; i++) {
    var box = inputs[i];
    box.classList.remove("invalid");

    var text = box.value.trim();
    if (text === "") {
      continue;   // empty box: nothing to save for this student
    }

    var number = Number(text);
    if (isNaN(number) || number < 0 || number > 100) {
      box.classList.add("invalid");
      badCount = badCount + 1;
    } else {
      newScores.push({ studentId: box.getAttribute("data-score"), subject: gradeFormSubject, score: number });
    }
  }

  if (badCount > 0) {
    showMessage(badCount + " score(s) are outside 0 to 100. Fix the highlighted boxes; nothing was saved.", "error");
    return;
  }
  if (newScores.length === 0) {
    showMessage("Type at least one score before saving.", "error");
    return;
  }

  // Keep every old grade except the ones we are replacing
  var oldGrades = getData(DB_KEYS.grades, []);
  var keptGrades = [];
  for (var j = 0; j < oldGrades.length; j++) {
    var old = oldGrades[j];
    var beingReplaced = false;
    if (old.subject === gradeFormSubject) {
      for (var k = 0; k < newScores.length; k++) {
        if (newScores[k].studentId === old.studentId) {
          beingReplaced = true;
        }
      }
    }
    if (!beingReplaced) {
      keptGrades.push(old);
    }
  }

  saveData(DB_KEYS.grades, keptGrades.concat(newScores));
  showMessage("Saved " + newScores.length + " score(s) for " + gradeFormSubject + ", " + gradeFormCohort + ".", "ok");
  drawGradeForm(gradeFormArea, gradeFormSubject, gradeFormCohort);
}


/* ---------------------------------------------------------------------
   8f. ADMIN GRADES PAGE (admin/grades.html)
   --------------------------------------------------------------------- */

function setupAdminGradesPage() {
  fillSelect(document.getElementById("gSubject"), getData(DB_KEYS.subjects, []), "Choose a subject");
  fillSelect(document.getElementById("gCohort"), COHORTS, "Choose a cohort");
  document.getElementById("loadBtn").addEventListener("click", handleAdminLoadClick);
}

function handleAdminLoadClick() {
  var subject = document.getElementById("gSubject").value;
  var cohort = document.getElementById("gCohort").value;
  if (subject === "" || cohort === "") {
    showMessage("Choose both a subject and a cohort first.", "error");
    return;
  }
  document.getElementById("flash").hidden = true;
  drawGradeForm(document.getElementById("gradeArea"), subject, cohort);
}


/* ---------------------------------------------------------------------
   8g. ADMIN DASHBOARD (admin/dashboard.html)
   Totals and the latest contact messages.
   --------------------------------------------------------------------- */

function setupAdminDashboardPage() {
  var user = getCurrentUser();
  document.getElementById("welcome").textContent = "Signed in as " + user.name + ".";

  // Add up what has been collected and what is still owed
  var ledger = getData(DB_KEYS.ledger, []);
  var collected = 0;
  var owed = 0;
  for (var i = 0; i < ledger.length; i++) {
    collected = collected + ledger[i].paid;
    owed = owed + Math.max(ledger[i].tuition - ledger[i].paid, 0);
  }

  var messages = getData(DB_KEYS.messages, []);
  document.getElementById("dStudents").textContent = getData(DB_KEYS.students, []).length;
  document.getElementById("dCollected").textContent = formatMoney(collected);
  document.getElementById("dBalance").textContent = formatMoney(owed);
  document.getElementById("dMessages").textContent = messages.length;

  var list = document.getElementById("messageList");
  if (messages.length === 0) {
    list.innerHTML = "<li>No messages yet. Messages sent from the Contact Us page appear here.</li>";
    return;
  }

  // Show the latest 5 messages, newest first
  var html = "";
  var count = 0;
  for (var j = messages.length - 1; j >= 0 && count < 5; j--) {
    var m = messages[j];
    html = html + '<li><span class="notice-date">' + escapeHtml(new Date(m.date).toLocaleString("en-JM")) +
      " - " + escapeHtml(m.topic) + "</span><strong>" + escapeHtml(m.name) + "</strong> (" + escapeHtml(m.email) +
      ")<br>" + escapeHtml(m.message) + "</li>";
    count = count + 1;
  }
  list.innerHTML = html;
}


/* ---------------------------------------------------------------------
   8h. FINANCIAL LEDGER (admin/ledger.html)
   Record payments and set tuition. The row that changed flashes.
   --------------------------------------------------------------------- */

function setupLedgerPage() {
  fillLedgerDropdowns();
  document.getElementById("payForm").addEventListener("submit", recordPayment);
  document.getElementById("tuitionForm").addEventListener("submit", saveTuition);
  document.getElementById("tuiStudent").addEventListener("change", showCurrentTuition);

  // If another browser tab changes the data, redraw the table
  window.addEventListener("storage", handleStorageChange);

  showCurrentTuition();
  drawLedger(null);
}

function handleStorageChange() {
  drawLedger(null);
}

function fillLedgerDropdowns() {
  var students = getData(DB_KEYS.students, []);
  var options = [];
  for (var i = 0; i < students.length; i++) {
    options.push({ value: students[i].id, label: students[i].id + " - " + students[i].name });
  }
  fillSelect(document.getElementById("payStudent"), options, "Choose a student");
  fillSelect(document.getElementById("tuiStudent"), options, "Choose a student");
}

// Show the chosen student's tuition in the tuition box
function showCurrentTuition() {
  var id = document.getElementById("tuiStudent").value;
  var record = null;
  if (id !== "") {
    record = findLedger(id);
  }
  var tuition = "";
  if (record) {
    tuition = record.tuition;
  }
  document.getElementById("tuiAmount").value = tuition;
}

// Runs when the payment form is submitted
function recordPayment(event) {
  event.preventDefault();
  var id = document.getElementById("payStudent").value;
  var amount = Number(document.getElementById("payAmount").value);

  if (id === "") {
    showMessage("Choose a student first.", "error");
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    showMessage("Enter a payment greater than zero.", "error");
    return;
  }

  var record = findLedger(id);
  var balance = record.tuition - record.paid;
  if (amount > balance) {
    showMessage("That is more than the balance of " + formatMoney(Math.max(balance, 0)) + ". Enter a smaller amount.", "error");
    return;
  }

  var statusBefore = getFeeStatus(record);
  record.paid = Math.round((record.paid + amount) * 100) / 100;
  replaceRecord(DB_KEYS.ledger, "studentId", id, record);
  addRecord(DB_KEYS.transactions, { id: "P" + Date.now(), studentId: id, amount: amount, date: new Date().toISOString() });

  var statusAfter = getFeeStatus(record);
  var note = "";
  if (statusBefore !== statusAfter) {
    note = " Status changed from " + statusBefore + " to " + statusAfter + ".";
  }
  showMessage("Recorded " + formatMoney(amount) + " for " + findStudent(id).name + "." + note, "ok");
  document.getElementById("payAmount").value = "";
  drawLedger(id);
}

// Runs when the tuition form is submitted
function saveTuition(event) {
  event.preventDefault();
  var id = document.getElementById("tuiStudent").value;
  var text = document.getElementById("tuiAmount").value;
  var amount = Number(text);

  if (id === "") {
    showMessage("Choose a student first.", "error");
    return;
  }
  if (isNaN(amount) || amount < 0 || text === "") {
    showMessage("Enter a tuition amount of zero or more.", "error");
    return;
  }

  var record = findLedger(id);
  record.tuition = amount;
  replaceRecord(DB_KEYS.ledger, "studentId", id, record);
  showMessage("Tuition for " + findStudent(id).name + " is now " + formatMoney(amount) + ".", "ok");
  drawLedger(id);
}

// Redraw the ledger table. flashId is the student whose row should flash.
function drawLedger(flashId) {
  var students = getData(DB_KEYS.students, []);
  var totalTuition = 0;
  var totalPaid = 0;
  var html = "";

  if (students.length === 0) {
    html = '<tr><td colspan="6">No students yet. Register students first.</td></tr>';
  }

  for (var i = 0; i < students.length; i++) {
    var s = students[i];
    var record = findLedger(s.id);
    if (record === null) {
      record = { tuition: 0, paid: 0 };
    }
    totalTuition = totalTuition + record.tuition;
    totalPaid = totalPaid + record.paid;

    var status = getFeeStatus(record);
    var rowClass = "";
    if (s.id === flashId) {
      rowClass = "flash-row";
    }
    html = html + '<tr class="' + rowClass + '"><td>' + escapeHtml(s.id) + "</td><td>" + escapeHtml(s.name) +
      "</td><td>" + formatMoney(record.tuition) + "</td><td>" + formatMoney(record.paid) + "</td><td>" +
      formatMoney(Math.max(record.tuition - record.paid, 0)) + "</td><td>" + feeBadge(status) + "</td></tr>";
  }
  document.getElementById("ledgerRows").innerHTML = html;

  document.getElementById("totals").innerHTML =
    "<span>Total tuition: <strong>" + formatMoney(totalTuition) + "</strong></span>" +
    "<span>Collected: <strong>" + formatMoney(totalPaid) + "</strong></span>" +
    "<span>Still owed: <strong>" + formatMoney(Math.max(totalTuition - totalPaid, 0)) + "</strong></span>";

  drawTransactions();
}

// Show the 8 most recent payments, newest first
function drawTransactions() {
  var transactions = getData(DB_KEYS.transactions, []);
  var html = "";
  var count = 0;

  for (var i = transactions.length - 1; i >= 0 && count < 8; i--) {
    var t = transactions[i];
    var student = findStudent(t.studentId);
    var who = t.studentId;
    if (student) {
      who = student.name;
    }
    html = html + "<tr><td>" + escapeHtml(new Date(t.date).toLocaleString("en-JM")) + "</td><td>" +
      escapeHtml(who) + "</td><td>" + formatMoney(t.amount) + "</td></tr>";
    count = count + 1;
  }

  if (html === "") {
    html = '<tr><td colspan="3">No payments recorded in this session yet.</td></tr>';
  }
  document.getElementById("txRows").innerHTML = html;
}


/* ---------------------------------------------------------------------
   8i. REPORT CARD (teacher/report-card.html)
   Works out a student's average, overall grade and class position,
   then draws a printable card.
   --------------------------------------------------------------------- */

function setupReportCardPage() {
  var students = getData(DB_KEYS.students, []);
  var options = [];
  for (var i = 0; i < students.length; i++) {
    options.push({ value: students[i].id, label: students[i].name + " (" + students[i].cohort + ")" });
  }
  fillSelect(document.getElementById("rcStudent"), options, "Choose a student");
  document.getElementById("makeBtn").addEventListener("click", handleMakeCardClick);
}

function handleMakeCardClick() {
  var id = document.getElementById("rcStudent").value;
  if (id === "") {
    showMessage("Choose a student first.", "error");
    return;
  }
  document.getElementById("flash").hidden = true;
  drawCard(id);
}

// Where does the student rank among classmates in the same cohort?
// Returns { place: 1, outOf: 4 }, or null if the student has no grades.
function classPosition(student) {
  var myAverage = averageOf(gradesFor(student.id));
  if (myAverage === null) {
    return null;
  }

  var allStudents = getData(DB_KEYS.students, []);
  var gradedCount = 0;       // classmates who have grades
  var betterCount = 0;       // classmates with a higher average
  for (var i = 0; i < allStudents.length; i++) {
    if (allStudents[i].cohort === student.cohort) {
      var average = averageOf(gradesFor(allStudents[i].id));
      if (average !== null) {
        gradedCount = gradedCount + 1;
        if (average > myAverage) {
          betterCount = betterCount + 1;
        }
      }
    }
  }
  return { place: betterCount + 1, outOf: gradedCount };
}

// 1 becomes "1st", 2 becomes "2nd", 11 becomes "11th" and so on
function ordinal(n) {
  var lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) {
    return n + "th";
  }
  var lastOne = n % 10;
  if (lastOne === 1) { return n + "st"; }
  if (lastOne === 2) { return n + "nd"; }
  if (lastOne === 3) { return n + "rd"; }
  return n + "th";
}

function drawCard(id) {
  var student = findStudent(id);
  var grades = gradesFor(id);
  var area = document.getElementById("cardArea");

  // The top part of the card (school name and student details)
  var top =
    '<article class="report-card"><header><h2>Windward Road Primary School</h2>' +
    "<p>143 Windward Rd, Kingston, Jamaica</p><p><strong>Student report card</strong></p></header>" +
    '<div class="report-meta"><span><strong>Name:</strong> ' + escapeHtml(student.name) + "</span>" +
    "<span><strong>ID:</strong> " + escapeHtml(student.id) + "</span>" +
    "<span><strong>Cohort:</strong> " + escapeHtml(student.cohort) + "</span>" +
    "<span><strong>Semester:</strong> " + escapeHtml(student.semester) + "</span>" +
    "<span><strong>Guardian:</strong> " + escapeHtml(student.guardian) + "</span></div>";

  if (grades.length === 0) {
    area.innerHTML = top + "<p>No grades have been entered for this student yet.</p></article>";
    return;
  }

  // One table row per subject
  var rows = "";
  for (var i = 0; i < grades.length; i++) {
    rows = rows + "<tr><td>" + escapeHtml(grades[i].subject) + "</td><td>" + grades[i].score + "</td><td>" +
      letterFor(grades[i].score) + "</td><td>" + remarkFor(grades[i].score) + "</td></tr>";
  }

  var average = averageOf(grades);
  var position = classPosition(student);
  var positionText = "n/a";
  if (position) {
    positionText = ordinal(position.place) + " of " + position.outOf;
  }

  area.innerHTML = top +
    '<div class="table-wrap"><table><thead><tr><th scope="col">Subject</th><th scope="col">Score</th><th scope="col">Grade</th><th scope="col">Remark</th></tr></thead><tbody>' +
    rows + "</tbody></table></div>" +
    '<div class="summary-row"><span>Subjects graded: <strong>' + grades.length + "</strong></span>" +
    "<span>Average: <strong>" + average.toFixed(1) + "%</strong></span>" +
    "<span>Overall grade: <strong>" + letterFor(average) + " (" + remarkFor(average) + ")</strong></span>" +
    "<span>Class position: <strong>" + positionText + "</strong></span></div>" +
    '<div class="signature-row"><span>Class teacher</span><span>Principal</span></div>' +
    '<div class="form-actions no-print"><button type="button" class="btn btn-secondary" id="printBtn">Print report card</button></div></article>';

  document.getElementById("printBtn").addEventListener("click", printPage);
}


/* ---------------------------------------------------------------------
   8j. TEACHER SUBJECTS (teacher/subjects.html)
   Step 1: pick a subject (only the teacher's own). Step 2: pick a cohort.
   Step 3: load the students on the grade entry page.
   --------------------------------------------------------------------- */

var chosenSubject = "";
var chosenCohort = "";

function setupTeacherSubjectsPage() {
  var teacher = findTeacher(getCurrentUser());
  var subjects = [];
  if (teacher) {
    subjects = teacher.subjects;
  }

  var subjectBox = document.getElementById("subjectChoices");
  if (subjects.length === 0) {
    subjectBox.innerHTML = "<p>No subjects are assigned to your account yet. Ask the administrator.</p>";
    return;
  }

  // One button for each of the teacher's subjects
  for (var i = 0; i < subjects.length; i++) {
    subjectBox.appendChild(makeChoiceButton(subjects[i]));
  }

  // One button for each cohort
  var cohortBox = document.getElementById("cohortChoices");
  for (var j = 0; j < COHORTS.length; j++) {
    cohortBox.appendChild(makeChoiceButton(COHORTS[j]));
  }

  subjectBox.addEventListener("click", handleSubjectClick);
  cohortBox.addEventListener("click", handleCohortClick);
  document.getElementById("loadBtn").addEventListener("click", handleLoadStudentsClick);
}

// Find the teacher record that belongs to the signed-in user
function findTeacher(user) {
  var list = getData(DB_KEYS.teachers, []);
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === user.teacherId) {
      return list[i];
    }
  }
  return null;
}

function makeChoiceButton(label) {
  var button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-pressed", "false");
  return button;
}

// Show one button in a group as chosen, and the others as not chosen
function markPressed(container, active) {
  var all = container.querySelectorAll("button");
  for (var i = 0; i < all.length; i++) {
    all[i].setAttribute("aria-pressed", "false");
  }
  active.setAttribute("aria-pressed", "true");
}

// Runs when a subject button is clicked
function handleSubjectClick(event) {
  if (event.target.tagName !== "BUTTON") {
    return;
  }
  chosenSubject = event.target.textContent;
  chosenCohort = "";
  markPressed(document.getElementById("subjectChoices"), event.target);
  document.getElementById("cohortPanel").hidden = false;
  document.getElementById("loadPanel").hidden = true;
  setStep(2);
}

// Runs when a cohort button is clicked
function handleCohortClick(event) {
  if (event.target.tagName !== "BUTTON") {
    return;
  }
  chosenCohort = event.target.textContent;
  markPressed(document.getElementById("cohortChoices"), event.target);
  document.getElementById("selectionText").textContent = chosenSubject + " for " + chosenCohort + ".";
  document.getElementById("loadPanel").hidden = false;
  setStep(3);
}

// Runs when "Load students" is clicked: remember the choice, open grade entry
function handleLoadStudentsClick() {
  var choice = { subject: chosenSubject, cohort: chosenCohort };
  sessionStorage.setItem(SELECTION_KEY, JSON.stringify(choice));
  window.location.href = "grade-entry.html";
}

// Update the progress pills: earlier steps "done", this step "active"
function setStep(n) {
  for (var i = 1; i <= 3; i++) {
    var pill = document.getElementById("step" + i);
    if (i < n) {
      pill.className = "done";
    } else if (i === n) {
      pill.className = "active";
    } else {
      pill.className = "";
    }
  }
}


/* ---------------------------------------------------------------------
   8k. TEACHER GRADE ENTRY (teacher/grade-entry.html)
   Reads the choice made on the subjects page, checks it belongs to this
   teacher, then shows the grade entry table.
   --------------------------------------------------------------------- */

function setupTeacherGradesPage() {
  // What did the teacher pick on the subjects page?
  var choice = null;
  try {
    choice = JSON.parse(sessionStorage.getItem(SELECTION_KEY));
  } catch (error) {
    choice = null;
  }
  if (!choice || !choice.subject || !choice.cohort) {
    window.location.href = "subjects.html";
    return;
  }

  // Does this subject really belong to this teacher?
  var teacher = findTeacher(getCurrentUser());
  if (!teacher || teacher.subjects.indexOf(choice.subject) === -1) {
    window.location.href = "subjects.html";
    return;
  }

  document.getElementById("selectionLine").textContent = choice.subject + " for " + choice.cohort + ".";
  drawGradeForm(document.getElementById("gradeArea"), choice.subject, choice.cohort);
}


/* ---------------------------------------------------------------------
   8l. VIEWER SEARCH (viewer/search.html)
   Read-only. Shows each match's profile, grades and fee statement.
   --------------------------------------------------------------------- */

function setupViewerSearchPage() {
  document.getElementById("q").addEventListener("input", handleSearchInput);
  drawResults("");
}

function handleSearchInput() {
  drawResults(document.getElementById("q").value);
}

// Show every student whose details contain the search text
function drawResults(query) {
  var needle = query.trim().toLowerCase();
  var students = getData(DB_KEYS.students, []);
  var html = "";
  var matchCount = 0;

  for (var i = 0; i < students.length; i++) {
    var s = students[i];
    var text = (s.id + " " + s.name + " " + s.cohort + " " + s.semester + " " + s.guardian).toLowerCase();
    if (text.indexOf(needle) !== -1) {
      matchCount = matchCount + 1;
      html = html + studentCard(s);
    }
  }

  document.getElementById("resultCount").textContent = matchCount + " student(s) found.";
  if (matchCount === 0) {
    html = '<p class="panel">No student matches that search. Try a different name or ID.</p>';
  }
  document.getElementById("results").innerHTML = html;
}

// Build the card for one student: details, grades and fees
function studentCard(s) {
  // Grades part
  var grades = gradesFor(s.id);
  var gradeHtml = "<p>No grades recorded yet.</p>";
  if (grades.length > 0) {
    var rows = "";
    for (var i = 0; i < grades.length; i++) {
      rows = rows + "<tr><td>" + escapeHtml(grades[i].subject) + "</td><td>" + grades[i].score + "</td><td>" +
        letterFor(grades[i].score) + "</td></tr>";
    }
    gradeHtml = '<div class="table-wrap"><table><thead><tr><th scope="col">Subject</th><th scope="col">Score</th><th scope="col">Grade</th></tr></thead><tbody>' +
      rows + "</tbody></table></div><p>Average: <strong>" + averageOf(grades).toFixed(1) + "%</strong></p>";
  }

  // Fees part
  var record = findLedger(s.id);
  var feeHtml = "<p>No fee record found.</p>";
  if (record) {
    feeHtml = "<p>Tuition " + formatMoney(record.tuition) + ", paid " + formatMoney(record.paid) + ", balance " +
      formatMoney(Math.max(record.tuition - record.paid, 0)) + " " + feeBadge(getFeeStatus(record)) + "</p>";
  }

  return '<article class="panel"><h3>' + escapeHtml(s.name) + " <small>(" + escapeHtml(s.id) + ")</small></h3>" +
    "<p>" + escapeHtml(s.cohort) + ", " + escapeHtml(s.semester) + ". Guardian: " + escapeHtml(s.guardian) + ".</p>" +
    "<h4>Grades</h4>" + gradeHtml + "<h4>Fee statement</h4>" + feeHtml + "</article>";
}


/* ---------------------------------------------------------------------
   8m. VIEWER REPORTS (viewer/reports.html)
   Read-only grade and fee reports with filters. Nothing is saved here.
   --------------------------------------------------------------------- */

function setupViewerReportsPage() {
  fillSelect(document.getElementById("rCohort"), COHORTS, "All cohorts");
  fillSelect(document.getElementById("rSubject"), getData(DB_KEYS.subjects, []), "All subjects");

  // Redraw the report whenever a filter changes
  document.getElementById("rType").addEventListener("change", drawReport);
  document.getElementById("rCohort").addEventListener("change", drawReport);
  document.getElementById("rSubject").addEventListener("change", drawReport);
  document.getElementById("rStatus").addEventListener("change", drawReport);
  document.getElementById("printBtn").addEventListener("click", printPage);

  drawReport();
}

// A small coloured bar for a percentage (red under 50, gold under 70, else green)
function barHtml(percent) {
  var width = Math.max(0, Math.min(100, percent));
  var level = "";
  if (width < 50) {
    level = "low";
  } else if (width < 70) {
    level = "mid";
  }
  return '<span class="bar ' + level + '" role="img" aria-label="' + Math.round(width) + ' percent"><i style="width:' + width + '%"></i></span>';
}

// Show the chosen report for the chosen cohort
function drawReport() {
  var type = document.getElementById("rType").value;
  var cohort = document.getElementById("rCohort").value;

  // Only show the filter that matches the report type
  document.getElementById("subjectField").hidden = type !== "grades";
  document.getElementById("statusField").hidden = type !== "fees";

  // Students in the chosen cohort (or everyone if no cohort is chosen)
  var allStudents = getData(DB_KEYS.students, []);
  var students = [];
  for (var i = 0; i < allStudents.length; i++) {
    if (cohort === "" || allStudents[i].cohort === cohort) {
      students.push(allStudents[i]);
    }
  }

  if (type === "grades") {
    drawGradesReport(students);
  } else {
    drawFeesReport(students);
  }
}

function drawGradesReport(students) {
  var subject = document.getElementById("rSubject").value;

  // Collect every matching grade
  var rows = [];
  for (var i = 0; i < students.length; i++) {
    var grades = gradesFor(students[i].id);
    for (var j = 0; j < grades.length; j++) {
      if (subject === "" || grades[j].subject === subject) {
        rows.push({ student: students[i], grade: grades[j] });
      }
    }
  }

  document.getElementById("reportHead").innerHTML =
    '<tr><th scope="col">Student</th><th scope="col">Cohort</th><th scope="col">Subject</th><th scope="col">Score</th><th scope="col">Grade</th><th scope="col">Chart</th></tr>';

  // Table rows, plus the total, highest and lowest score
  var bodyHtml = "";
  var total = 0;
  var highest = 0;
  var lowest = 100;
  for (var k = 0; k < rows.length; k++) {
    var score = rows[k].grade.score;
    total = total + score;
    if (score > highest) { highest = score; }
    if (score < lowest) { lowest = score; }
    bodyHtml = bodyHtml + "<tr><td>" + escapeHtml(rows[k].student.name) + "</td><td>" + escapeHtml(rows[k].student.cohort) + "</td><td>" +
      escapeHtml(rows[k].grade.subject) + "</td><td>" + score + "</td><td>" + letterFor(score) +
      "</td><td>" + barHtml(score) + "</td></tr>";
  }
  if (rows.length === 0) {
    bodyHtml = '<tr><td colspan="6">No grades match these filters.</td></tr>';
  }
  document.getElementById("reportBody").innerHTML = bodyHtml;

  var summaryHtml = "<span>Records: <strong>" + rows.length + "</strong></span>";
  if (rows.length > 0) {
    summaryHtml = summaryHtml + "<span>Average: <strong>" + (total / rows.length).toFixed(1) + "%</strong></span>" +
      "<span>Highest: <strong>" + highest + "</strong></span>" +
      "<span>Lowest: <strong>" + lowest + "</strong></span>";
  }
  document.getElementById("reportSummary").innerHTML = summaryHtml;
}

function drawFeesReport(students) {
  var status = document.getElementById("rStatus").value;

  // Collect every matching fee record
  var rows = [];
  for (var i = 0; i < students.length; i++) {
    var record = findLedger(students[i].id);
    if (record && (status === "" || getFeeStatus(record) === status)) {
      rows.push({ student: students[i], record: record });
    }
  }

  document.getElementById("reportHead").innerHTML =
    '<tr><th scope="col">Student</th><th scope="col">Cohort</th><th scope="col">Tuition</th><th scope="col">Paid</th><th scope="col">Balance</th><th scope="col">Status</th><th scope="col">Paid so far</th></tr>';

  // Table rows, plus the total tuition and total paid
  var bodyHtml = "";
  var tuition = 0;
  var paid = 0;
  for (var j = 0; j < rows.length; j++) {
    var r = rows[j].record;
    tuition = tuition + r.tuition;
    paid = paid + r.paid;

    var percent = 100;
    if (r.tuition !== 0) {
      percent = (r.paid / r.tuition) * 100;
    }
    bodyHtml = bodyHtml + "<tr><td>" + escapeHtml(rows[j].student.name) + "</td><td>" + escapeHtml(rows[j].student.cohort) + "</td><td>" +
      formatMoney(r.tuition) + "</td><td>" + formatMoney(r.paid) + "</td><td>" +
      formatMoney(Math.max(r.tuition - r.paid, 0)) + "</td><td>" + feeBadge(getFeeStatus(r)) +
      "</td><td>" + barHtml(percent) + "</td></tr>";
  }
  if (rows.length === 0) {
    bodyHtml = '<tr><td colspan="7">No fee records match these filters.</td></tr>';
  }
  document.getElementById("reportBody").innerHTML = bodyHtml;

  document.getElementById("reportSummary").innerHTML = "<span>Accounts: <strong>" + rows.length + "</strong></span>" +
    "<span>Tuition: <strong>" + formatMoney(tuition) + "</strong></span>" +
    "<span>Collected: <strong>" + formatMoney(paid) + "</strong></span>" +
    "<span>Still owed: <strong>" + formatMoney(Math.max(tuition - paid, 0)) + "</strong></span>";
}


/* =====================================================================
   9. START-UP
   When the page has finished loading, do the shared jobs, then run the
   code for whichever page is open (found from the file name).
   ===================================================================== */

document.addEventListener("DOMContentLoaded", startPage);

function startPage() {
  // Jobs every page needs
  markCurrentNavLink();
  addDashboardLink();
  setupMenuToggle();
  showStats();
  showNotices();
  setFooterYear();
  updateNavLink("navAuth", getRootPath());

  // The page guard already sent this visitor away, so stop here
  if (guardFailed) {
    return;
  }

  // Run the code for the page that is open
  var page = getPageName();

  if (page === "login") {
    setupLoginPage();
  } else if (page === "contact") {
    setupContactPage();
  } else if (page === "about") {
    setupAboutPage();
  } else if (page === "students") {
    setupStudentsPage();
  } else if (page === "grades") {
    setupAdminGradesPage();
  } else if (page === "dashboard") {
    setupAdminDashboardPage();
  } else if (page === "ledger") {
    setupLedgerPage();
  } else if (page === "report-card") {
    setupReportCardPage();
  } else if (page === "subjects") {
    setupTeacherSubjectsPage();
  } else if (page === "grade-entry") {
    setupTeacherGradesPage();
  } else if (page === "search") {
    setupViewerSearchPage();
  } else if (page === "reports") {
    setupViewerReportsPage();
  }
  // Any other page (like index.html) needs no extra code.
}
