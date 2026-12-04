/*
  Windward Road Primary School Portal - 143 Windward Rd, Kingston, Jamaica
  CIT2011 Web Programming - Group Assignment
  Joel Bailey, 2403157, Friday 7-9
  [Member 2-5: add name, ID#, lab day/time]
  File: js/portal.js
  Purpose: ALL portal JavaScript in one file. Sections, in order:
    1. Storage      (was storage.js)       - DB, seed data, fee status rule
    2. Auth         (was auth.js)          - login, logout, role guards
    3. UI helpers   (was ui.js)            - shared helpers, page guard, nav
    4. Shared parts (was main.js)          - menu, stats, notices, footer
    5. Page code    (login, contact, about, students, grade-form,
                     admin-grades, admin-dashboard, ledger, report-card,
                     teacher-subjects, teacher-grades, viewer-search,
                     viewer-reports)
    6. Router                              - runs only the current page's code
  Load this ONE file at the end of <body> on every page (the page guard in
  section 3 reads document.body, so the body must already exist).
*/


/* =====================================================================
   1. STORAGE (simulated database)
   ===================================================================== */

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

var DB = {
  // Read an array/object from localStorage; return fallback if missing or corrupt
  get: function (key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      console.error("Could not read " + key, err);
      return fallback;
    }
  },

  // Save a value to localStorage as JSON
  set: function (key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error("Could not save " + key, err);
      return false;
    }
  },

  // Add a record to a stored array
  add: function (key, record) {
    var list = DB.get(key, []);
    list.push(record);
    return DB.set(key, list);
  },

  // Remove records for which matchFn returns true
  remove: function (key, matchFn) {
    var list = DB.get(key, []).filter(function (item) { return !matchFn(item); });
    return DB.set(key, list);
  },

  // Replace the first record for which matchFn returns true
  update: function (key, matchFn, newRecord) {
    var list = DB.get(key, []);
    for (var i = 0; i < list.length; i++) {
      if (matchFn(list[i])) { list[i] = newRecord; break; }
    }
    return DB.set(key, list);
  },

  // Wipe everything and reseed (handy while testing)
  reset: function () {
    Object.keys(DB_KEYS).forEach(function (name) { localStorage.removeItem(DB_KEYS[name]); });
    DB.seed();
  },

  // First visit only: load sample data so every page has something to show
  seed: function () {
    if (localStorage.getItem(DB_KEYS.seeded) === "yes") { return; }

    // Sample logins (plain text is acceptable for this mock project only)
    DB.set(DB_KEYS.users, [
      { username: "admin",   password: "Admin@123", role: "admin",   name: "School Administrator" },
      { username: "teacher", password: "Teach@123", role: "teacher", name: "Mrs. Amanda Brown", teacherId: "T01" },
      { username: "viewer",  password: "View@123",  role: "viewer",  name: "Authorized Viewer" }
    ]);

    DB.set(DB_KEYS.subjects, [
      "Mathematics", "English Language", "Science",
      "Social Studies", "Civics", "Religious Education"
    ]);

    // Sample teachers and the subjects each one teaches
    DB.set(DB_KEYS.teachers, [
      { id: "T01", name: "Mrs. Amanda Brown",    subjects: ["Mathematics", "Science"] },
      { id: "T02", name: "Mr. Daniel Williams",  subjects: ["English Language", "Civics"] },
      { id: "T03", name: "Mrs. Sophia Campbell",  subjects: ["Social Studies", "Religious Education"] },
      { id: "T04", name: "Mr. Michael Johnson",  subjects: ["Mathematics", "English Language"] },
      { id: "T05", name: "Mrs. Rachel Thompson",  subjects: ["Science", "Social Studies"] }
    ]);

    // Sample students; cohort = grade level, semester = active term
    DB.set(DB_KEYS.students, [
      { id: "S001", name: "Student One",   cohort: "Grade 4", semester: "Semester 1", guardian: "Guardian One" },
      { id: "S002", name: "Student Two",   cohort: "Grade 4", semester: "Semester 1", guardian: "Guardian Two" },
      { id: "S003", name: "Student Three", cohort: "Grade 5", semester: "Semester 1", guardian: "Guardian Three" },
      { id: "S004", name: "Student Four",  cohort: "Grade 5", semester: "Semester 1", guardian: "Guardian Four" },
      { id: "S005", name: "Student Five",  cohort: "Grade 6", semester: "Semester 1", guardian: "Guardian Five" },
      { id: "S006", name: "Student Six",   cohort: "Grade 6", semester: "Semester 1", guardian: "Guardian Six" }
    ]);

    // Grades: one record per student per subject (score out of 100)
    DB.set(DB_KEYS.grades, [
      { studentId: "S001", subject: "Mathematics",      score: 78 },
      { studentId: "S001", subject: "English Language", score: 84 },
      { studentId: "S002", subject: "Mathematics",      score: 65 },
      { studentId: "S003", subject: "Science",          score: 91 },
      { studentId: "S005", subject: "Civics",           score: 72 }
    ]);

    // Ledger amounts are in Jamaican dollars (JMD)
    DB.set(DB_KEYS.ledger, [
      { studentId: "S001", tuition: 15000, paid: 15000 },
      { studentId: "S002", tuition: 15000, paid: 7500 },
      { studentId: "S003", tuition: 15000, paid: 0 },
      { studentId: "S004", tuition: 15000, paid: 15000 },
      { studentId: "S005", tuition: 15000, paid: 5000 },
      { studentId: "S006", tuition: 15000, paid: 0 }
    ]);

    DB.set(DB_KEYS.notices, [
      { date: "2026-11-23", text: "Report cards for this term will be generated through the portal once all grades are entered." },
      { date: "2026-11-16", text: "Parents and guardians can check fee balances with the school office." },
      { date: "2026-11-09", text: "Teachers: please enter all assessment grades before the end of term." }
    ]);

    localStorage.setItem(DB_KEYS.seeded, "yes");
  }
};

/*
  Fee status rule used by the ledger everywhere:
    Paid        = balance is 0 or less
    Pending     = some money paid, balance remains
    Outstanding = nothing paid yet
*/
function getFeeStatus(record) {
  var balance = record.tuition - record.paid;
  if (balance <= 0) { return "Paid"; }
  if (record.paid > 0) { return "Pending"; }
  return "Outstanding";
}

DB.seed();

  <!-- JAVASCRIPT FILES -->

  <script src="../js/portal.js"></script>

  <!-- TEACHER SEARCH FUNCTION -->

  <script>

    const staffFilter = document.getElementById("staffFilter");

    const teacherRows = document.getElementById("teacherRows");

    staffFilter.addEventListener("input", function () {

      const searchValue = this.value.toLowerCase();

      const rows = teacherRows.querySelectorAll("tr");

      rows.forEach(function (row) {

        const teacherInfo = row.textContent.toLowerCase();

        if (teacherInfo.includes(searchValue)) {

          row.style.display = "";

        } else {

          row.style.display = "none";

        }

      });

    });


    

  </script>


/* =====================================================================
   2. AUTH (login, logout, session, role guards)
   The session lives in sessionStorage so it ends when the tab closes.
   ===================================================================== */

var SESSION_KEY = "wrps_session";

// Where each role lands after login
var ROLE_HOME = {
  admin: "admin/dashboard.html",
  teacher: "teacher/subjects.html",
  viewer: "viewer/search.html"
};

var Auth = {
  // Check credentials against stored users; returns the user or null
  login: function (username, password) {
    var users = DB.get(DB_KEYS.users, []);
    var cleanName = String(username).trim().toLowerCase();
    for (var i = 0; i < users.length; i++) {
      if (users[i].username === cleanName && users[i].password === password) {
        var session = { username: users[i].username, role: users[i].role, name: users[i].name, teacherId: users[i].teacherId || null };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
        return session;
      }
    }
    return null;
  },

  // Return the logged-in user or null
  current: function () {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch (err) {
      return null;
    }
  },

  logout: function () {
    sessionStorage.removeItem(SESSION_KEY);
  },

  // Path to the dashboard for a role, relative to the site root
  homeFor: function (role) {
    return ROLE_HOME[role] || "index.html";
  },

  // Call at the top of a protected page. allowedRoles is an array like ["admin"].
  // rootPath is "" for pages in the root and "../" for pages in a subfolder.
  requireRole: function (allowedRoles, rootPath) {
    var user = Auth.current();
    if (!user || allowedRoles.indexOf(user.role) === -1) {
      window.location.href = (rootPath || "") + "login.html";
      return null;
    }
    return user;
  },

  // Turn the nav "Log in" link into a log out link when signed in
  updateNav: function (linkId, rootPath) {
    var link = document.getElementById(linkId);
    if (!link) { return; }
    var user = Auth.current();
    if (!user) { return; }
    link.textContent = "Log out (" + user.username + ")";
    link.setAttribute("href", "#");
    link.addEventListener("click", function (event) {
      event.preventDefault();
      Auth.logout();
      window.location.href = (rootPath || "") + "index.html";
    });
  }
};


/* =====================================================================
   3. UI HELPERS + CONSTANTS + PAGE GUARD (original ui.js)
   ===================================================================== */

/*
  Purpose: helpers shared by every page (escaping, dropdowns, ids, grade
  letters, page guard, current-link highlighting).
*/

var COHORTS = ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6"];
var SEMESTERS = ["Semester 1", "Semester 2"];
var DEFAULT_TUITION = 15000;

var UI = {
  // Escape text before putting it inside innerHTML strings
  esc: function (text) {
    return String(text).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  },

  money: function (amount) {
    return "J$" + Number(amount).toLocaleString("en-JM", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  },

  // Show a status message in the element with id="flash"
  flash: function (message, type) {
    var box = document.getElementById("flash");
    if (!box) { return; }
    box.className = "flash flash-" + (type || "ok");
    box.textContent = message;
    box.hidden = false;
  },

  // Fill a <select>. items can be strings or {value, label} objects.
  fillSelect: function (select, items, placeholder) {
    select.innerHTML = "";
    if (placeholder !== undefined) {
      var first = document.createElement("option");
      first.value = "";
      first.textContent = placeholder;
      select.appendChild(first);
    }
    items.forEach(function (item) {
      var op = document.createElement("option");
      op.value = typeof item === "string" ? item : item.value;
      op.textContent = typeof item === "string" ? item : item.label;
      select.appendChild(op);
    });
  },

  // Next id such as S007 from a list of {id: "S006"} records
  nextId: function (prefix, list) {
    var max = 0;
    list.forEach(function (rec) {
      var n = parseInt(String(rec.id).replace(prefix, ""), 10);
      if (n > max) { max = n; }
    });
    var text = String(max + 1);
    while (text.length < 3) { text = "0" + text; }
    return prefix + text;
  },

  badge: function (status) {
    return '<span class="badge badge-' + status.toLowerCase() + '">' + status + "</span>";
  },

  findStudent: function (id) {
    var list = DB.get(DB_KEYS.students, []);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { return list[i]; }
    }
    return null;
  },

  findLedger: function (id) {
    var list = DB.get(DB_KEYS.ledger, []);
    for (var i = 0; i < list.length; i++) {
      if (list[i].studentId === id) { return list[i]; }
    }
    return null;
  },

  // All grade records for one student
  gradesFor: function (id) {
    return DB.get(DB_KEYS.grades, []).filter(function (g) { return g.studentId === id; });
  },

  average: function (records) {
    if (records.length === 0) { return null; }
    var total = 0;
    records.forEach(function (g) { total += g.score; });
    return total / records.length;
  },

  // Grading scale used on the report card
  letter: function (score) {
    if (score >= 80) { return "A"; }
    if (score >= 70) { return "B"; }
    if (score >= 60) { return "C"; }
    if (score >= 50) { return "D"; }
    return "F";
  },

  remark: function (score) {
    if (score >= 80) { return "Excellent"; }
    if (score >= 70) { return "Very good"; }
    if (score >= 60) { return "Good"; }
    if (score >= 50) { return "Fair"; }
    return "Needs support";
  }
};

// Page guard: pages with data-roles="admin,teacher" redirect to login for anyone else
window.GUARD_FAILED = false;
(function () {
  var roles = document.body.getAttribute("data-roles");
  if (!roles) { return; }
  var root = document.body.getAttribute("data-root") || "";
  if (!Auth.requireRole(roles.split(","), root)) { window.GUARD_FAILED = true; }
})();

// Mark the nav link for the page we are on
document.addEventListener("DOMContentLoaded", function () {
  var here = window.location.pathname.split("/").pop() || "index.html";
  var links = document.querySelectorAll(".main-nav a");
  for (var i = 0; i < links.length; i++) {
    var target = (links[i].getAttribute("href") || "").split("/").pop();
    if (target === here) { links[i].setAttribute("aria-current", "page"); }
  }
});

// When signed in, make sure the nav has a link back to the user's own dashboard
document.addEventListener("DOMContentLoaded", function () {
  var user = Auth.current();
  var list = document.querySelector(".main-nav ul");
  if (!user || !list) { return; }
  var root = document.body.getAttribute("data-root") || "";
  var target = root + Auth.homeFor(user.role);
  var links = list.querySelectorAll("a");
  for (var i = 0; i < links.length; i++) {
    if (links[i].getAttribute("href") === target) { return; }
  }
  var li = document.createElement("li");
  var a = document.createElement("a");
  a.href = target;
  a.textContent = "My dashboard";
  li.appendChild(a);
  list.insertBefore(li, list.firstChild);
});


/* =====================================================================
   4. SHARED PAGE PARTS (menu toggle, live figures, notices, footer year)
   ===================================================================== */

// Mobile menu: show/hide the nav and keep aria-expanded accurate
function setupMenuToggle() {
  var button = document.getElementById("menuToggle");
  var nav = document.getElementById("mainNav");
  if (!button || !nav) { return; }

  button.addEventListener("click", function () {
    var isOpen = nav.classList.toggle("open");
    button.setAttribute("aria-expanded", String(isOpen));
  });

  // Close the menu with Escape for keyboard users
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      nav.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
      button.focus();
    }
  });
}

// Fill the "at a glance" numbers from stored data
function showStats() {
  var students = DB.get(DB_KEYS.students, []);
  var teachers = DB.get(DB_KEYS.teachers, []);
  var subjects = DB.get(DB_KEYS.subjects, []);
  var ledger = DB.get(DB_KEYS.ledger, []);

  var paidCount = ledger.filter(function (rec) { return getFeeStatus(rec) === "Paid"; }).length;
  var paidPercent = ledger.length === 0 ? 0 : Math.round((paidCount / ledger.length) * 100);

  setText("statStudents", students.length);
  setText("statTeachers", teachers.length);
  setText("statSubjects", subjects.length);
  setText("statPaid", paidPercent + "%");
}

// Build the notice list with DOM methods (textContent keeps it safe)
function showNotices() {
  var list = document.getElementById("noticeList");
  if (!list) { return; }

  var notices = DB.get(DB_KEYS.notices, []);
  list.innerHTML = "";

  if (notices.length === 0) {
    var empty = document.createElement("li");
    empty.textContent = "No notices right now.";
    list.appendChild(empty);
    return;
  }

  notices.forEach(function (notice) {
    var item = document.createElement("li");
    var date = document.createElement("span");
    date.className = "notice-date";
    date.textContent = formatDate(notice.date);
    var text = document.createElement("span");
    text.textContent = notice.text;
    item.appendChild(date);
    item.appendChild(text);
    list.appendChild(item);
  });
}

function setFooterYear() {
  setText("year", new Date().getFullYear());
}

// Small helpers
function setText(id, value) {
  var el = document.getElementById(id);
  if (el) { el.textContent = value; }
}

function formatDate(isoString) {
  var d = new Date(isoString + "T00:00:00");
  return d.toLocaleDateString("en-JM", { year: "numeric", month: "long", day: "numeric" });
}


/* =====================================================================
   5a. LOGIN PAGE (login.html)
   Checks both fields, calls Auth.login and sends the user to the
   dashboard for their role.
   ===================================================================== */

function initLogin() {
  var form = document.getElementById("loginForm");
  var userBox = document.getElementById("username");
  var passBox = document.getElementById("password");
  var hint = document.getElementById("roleHint");

  // ?role=admin|teacher|viewer comes from the cards on the home page
  var params = new URLSearchParams(window.location.search);
  var labels = { admin: "an administrator", teacher: "a teacher", viewer: "an authorized viewer" };
  if (labels[params.get("role")]) {
    hint.textContent = "Logging in as " + labels[params.get("role")] + ".";
    hint.hidden = false;
  }

  // Already signed in? Offer a way back to the dashboard.
  var current = Auth.current();
  if (current) {
    UI.flash("You are signed in as " + current.username + ". Open your dashboard from the link below or log out first.", "ok");
    var link = document.createElement("a");
    link.href = Auth.homeFor(current.role);
    link.textContent = "Go to my dashboard";
    document.getElementById("flash").appendChild(document.createElement("br"));
    document.getElementById("flash").appendChild(link);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    document.getElementById("usernameError").textContent = "";
    document.getElementById("passwordError").textContent = "";
    userBox.classList.remove("invalid");
    passBox.classList.remove("invalid");

    var ok = true;
    if (userBox.value.trim() === "") {
      document.getElementById("usernameError").textContent = "Enter your username.";
      userBox.classList.add("invalid");
      ok = false;
    }
    if (passBox.value === "") {
      document.getElementById("passwordError").textContent = "Enter your password.";
      passBox.classList.add("invalid");
      ok = false;
    }
    if (!ok) { return; }

    var user = Auth.login(userBox.value, passBox.value);
    if (user === null) {
      UI.flash("That username and password do not match. Check them and try again.", "error");
      passBox.value = "";
      passBox.focus();
      return;
    }
    window.location.href = Auth.homeFor(user.role);
  });
}


/* =====================================================================
   5b. CONTACT PAGE (contact.html)
   HTML5 attributes (required, pattern, minlength, type="email") describe
   the rules; this code reads the Constraint Validation API and shows a
   clear message under each field.
   ===================================================================== */

var FIELD_MESSAGES = {
  fullName: { valueMissing: "Enter your full name.", tooShort: "Use at least 2 characters.", patternMismatch: "Use letters, spaces, apostrophes, full stops or hyphens only." },
  email: { valueMissing: "Enter your email address.", typeMismatch: "Use a format like name@example.com.", patternMismatch: "Use a format like name@example.com." },
  phone: { patternMismatch: "Use a Jamaican number such as 876-555-1234." },
  topic: { valueMissing: "Choose a reason for contacting us." },
  message: { valueMissing: "Write your message.", tooShort: "Write at least 10 characters." }
};

function initContact() {
  var form = document.getElementById("contactForm");
  var messageBox = document.getElementById("message");
  var counter = document.getElementById("counter");

  messageBox.addEventListener("input", function () {
    counter.textContent = messageBox.value.length;
  });

  // Check a field as the user leaves it
  Object.keys(FIELD_MESSAGES).forEach(function (name) {
    form.elements[name].addEventListener("blur", function () { checkField(form.elements[name]); });
  });

  form.addEventListener("reset", function () {
    counter.textContent = "0";
    Object.keys(FIELD_MESSAGES).forEach(function (name) { clearError(form.elements[name]); });
    document.getElementById("flash").hidden = true;
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var firstBad = null;
    Object.keys(FIELD_MESSAGES).forEach(function (name) {
      if (!checkField(form.elements[name]) && firstBad === null) { firstBad = form.elements[name]; }
    });
    if (firstBad !== null) {
      UI.flash("Fix the highlighted fields and send again.", "error");
      firstBad.focus();
      return;
    }

    DB.add(DB_KEYS.messages, {
      id: "M" + Date.now(),
      date: new Date().toISOString(),
      name: form.elements.fullName.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      topic: form.elements.topic.value,
      message: form.elements.message.value.trim()
    });
    form.reset();
    UI.flash("Message sent. The school office will reply by email.", "ok");
  });
}

// Returns true when the field is valid; otherwise shows the matching message
function checkField(field) {
  var error = document.getElementById(field.name + "Error");
  if (field.validity.valid) {
    clearError(field);
    return true;
  }
  var rules = FIELD_MESSAGES[field.name];
  var text = "Check this field.";
  for (var key in rules) {
    if (field.validity[key]) { text = rules[key]; break; }
  }
  error.textContent = text;
  field.classList.add("invalid");
  return false;
}

function clearError(field) {
  document.getElementById(field.name + "Error").textContent = "";
  field.classList.remove("invalid");
}


/* =====================================================================
   5c. ABOUT PAGE (about.html)
   Achievements list and teacher directory with a live filter.
   ===================================================================== */

var ACHIEVEMENTS = [
  "Add a milestone here, for example a national exam result or competition win.",
  "Add a sports or arts achievement here.",
  "Add a community or service award here."
];

function initAbout() {
  // about.html already has its achievement cards and teacher table written
  // in the HTML (with its own inline filter), so only build them from data
  // when the page has an empty container for them.
  var list = document.getElementById("achievementList");
  if (list) {
    ACHIEVEMENTS.forEach(function (text) {
      var li = document.createElement("li");
      li.textContent = text;
      list.appendChild(li);
    });
  }

  var body = document.getElementById("teacherRows");
  var filterBox = document.getElementById("staffFilter");
  if (!body || !filterBox || body.children.length > 0) { return; }
  drawTeachers("");
  filterBox.addEventListener("input", function () { drawTeachers(filterBox.value); });
}

function drawTeachers(query) {
  var body = document.getElementById("teacherRows");
  var needle = query.trim().toLowerCase();
  var teachers = DB.get(DB_KEYS.teachers, []).filter(function (t) {
    return t.name.toLowerCase().indexOf(needle) !== -1 ||
           t.subjects.join(" ").toLowerCase().indexOf(needle) !== -1;
  });

  if (teachers.length === 0) {
    body.innerHTML = '<tr><td colspan="2">No teachers match that search.</td></tr>';
    return;
  }
  body.innerHTML = teachers.map(function (t) {
    return "<tr><td>" + UI.esc(t.name) + "</td><td>" + UI.esc(t.subjects.join(", ")) + "</td></tr>";
  }).join("");
}


/* =====================================================================
   5d. STUDENT REGISTRY (admin/students.html)
   Create, read, update, delete. New students also get a ledger record;
   deleting a student also removes their grades, ledger record and payments.
   ===================================================================== */

var editingId = null;

function initStudents() {
  UI.fillSelect(document.getElementById("sCohort"), COHORTS, "Choose a cohort");
  UI.fillSelect(document.getElementById("sSemester"), SEMESTERS, "Choose a semester");
  UI.fillSelect(document.getElementById("fCohort"), COHORTS, "All cohorts");
  UI.fillSelect(document.getElementById("fSemester"), SEMESTERS, "All semesters");

  document.getElementById("studentForm").addEventListener("submit", saveStudent);
  document.getElementById("cancelBtn").addEventListener("click", resetForm);
  document.getElementById("fCohort").addEventListener("change", drawStudents);
  document.getElementById("fSemester").addEventListener("change", drawStudents);
  document.getElementById("studentRows").addEventListener("click", rowClick);

  drawStudents();
}

// Read the form, validate, then add or update
function saveStudent(event) {
  event.preventDefault();
  var fields = ["sName", "sGuardian", "sCohort", "sSemester"];
  var messages = {
    sName: "Enter the student's name using letters only (at least 2).",
    sGuardian: "Enter the parent or guardian's name using letters only.",
    sCohort: "Choose a cohort.",
    sSemester: "Choose a semester."
  };

  var firstBad = null;
  fields.forEach(function (id) {
    var box = document.getElementById(id);
    var err = document.getElementById(id + "Error");
    if (box.validity.valid) {
      err.textContent = "";
      box.classList.remove("invalid");
    } else {
      err.textContent = messages[id];
      box.classList.add("invalid");
      if (firstBad === null) { firstBad = box; }
    }
  });
  if (firstBad !== null) { firstBad.focus(); return; }

  var students = DB.get(DB_KEYS.students, []);
  var record = {
    id: editingId,
    name: document.getElementById("sName").value.trim(),
    guardian: document.getElementById("sGuardian").value.trim(),
    cohort: document.getElementById("sCohort").value,
    semester: document.getElementById("sSemester").value
  };

  if (editingId === null) {
    record.id = UI.nextId("S", students);
    DB.add(DB_KEYS.students, record);
    DB.add(DB_KEYS.ledger, { studentId: record.id, tuition: DEFAULT_TUITION, paid: 0 });
    UI.flash(record.name + " registered with ID " + record.id + ".", "ok");
  } else {
    DB.update(DB_KEYS.students, function (s) { return s.id === editingId; }, record);
    UI.flash(record.name + " updated.", "ok");
  }
  resetForm();
  drawStudents();
}

function resetForm() {
  editingId = null;
  document.getElementById("studentForm").reset();
  document.getElementById("formTitle").textContent = "Register a student";
  document.getElementById("saveBtn").textContent = "Register student";
  document.getElementById("cancelBtn").hidden = true;
  ["sName", "sGuardian", "sCohort", "sSemester"].forEach(function (id) {
    document.getElementById(id + "Error").textContent = "";
    document.getElementById(id).classList.remove("invalid");
  });
}

// Draw the table, applying the cohort and semester filters
function drawStudents() {
  var cohort = document.getElementById("fCohort").value;
  var semester = document.getElementById("fSemester").value;
  var all = DB.get(DB_KEYS.students, []);
  var shown = all.filter(function (s) {
    return (cohort === "" || s.cohort === cohort) && (semester === "" || s.semester === semester);
  });

  document.getElementById("countText").textContent = "Showing " + shown.length + " of " + all.length + " students.";
  var body = document.getElementById("studentRows");
  if (shown.length === 0) {
    body.innerHTML = '<tr><td colspan="6">No students match. Register one above or change the filters.</td></tr>';
    return;
  }
  body.innerHTML = shown.map(function (s) {
    return "<tr><td>" + UI.esc(s.id) + "</td><td>" + UI.esc(s.name) + "</td><td>" + UI.esc(s.cohort) +
      "</td><td>" + UI.esc(s.semester) + "</td><td>" + UI.esc(s.guardian) + "</td>" +
      '<td><div class="row-actions">' +
      '<button type="button" class="btn btn-small btn-secondary" data-edit="' + UI.esc(s.id) + '">Edit</button>' +
      '<button type="button" class="btn btn-small btn-danger" data-delete="' + UI.esc(s.id) + '">Delete</button>' +
      "</div></td></tr>";
  }).join("");
}

// One listener on the table handles every Edit and Delete button
function rowClick(event) {
  var editId = event.target.getAttribute("data-edit");
  var deleteId = event.target.getAttribute("data-delete");

  if (editId) {
    var s = UI.findStudent(editId);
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

  if (deleteId) {
    var target = UI.findStudent(deleteId);
    if (!window.confirm("Delete " + target.name + "? Their grades and fee record are removed too.")) { return; }
    DB.remove(DB_KEYS.students, function (x) { return x.id === deleteId; });
    DB.remove(DB_KEYS.grades, function (g) { return g.studentId === deleteId; });
    DB.remove(DB_KEYS.ledger, function (l) { return l.studentId === deleteId; });
    DB.remove(DB_KEYS.transactions, function (t) { return t.studentId === deleteId; });
    if (editingId === deleteId) { resetForm(); }
    UI.flash(target.name + " was deleted.", "ok");
    drawStudents();
  }
}


/* =====================================================================
   5e. GRADE FORM (shared batch grade-entry table)
   Used by the administrator's academic matrix and the teacher's grade
   entry page. GradeForm.render(container, subject, cohort) draws one row
   per student with a score box (0-100) and saves every filled box at once.
   ===================================================================== */

var GradeForm = {
  // Score for a student in a subject, or null if none recorded
  find: function (grades, studentId, subject) {
    for (var i = 0; i < grades.length; i++) {
      if (grades[i].studentId === studentId && grades[i].subject === subject) { return grades[i].score; }
    }
    return null;
  },

  render: function (container, subject, cohort) {
    var students = DB.get(DB_KEYS.students, []).filter(function (s) { return s.cohort === cohort; });
    if (students.length === 0) {
      container.innerHTML = "<p>No students are registered in " + UI.esc(cohort) + " yet.</p>";
      return;
    }

    var grades = DB.get(DB_KEYS.grades, []);
    var rows = students.map(function (s) {
      var score = GradeForm.find(grades, s.id, subject);
      return "<tr><td>" + UI.esc(s.id) + "</td><td>" + UI.esc(s.name) + "</td>" +
        "<td>" + (score === null ? "Not graded" : score) + "</td>" +
        '<td><input type="number" min="0" max="100" step="0.5" data-score="' + UI.esc(s.id) + '"' +
        ' value="' + (score === null ? "" : score) + '" aria-label="Score for ' + UI.esc(s.name) + '"></td>' +
        '<td><button type="button" class="btn btn-small btn-secondary" data-clear="' + UI.esc(s.id) + '">Clear</button></td></tr>';
    }).join("");

    container.innerHTML = "<h3>" + UI.esc(subject) + ", " + UI.esc(cohort) + "</h3>" +
      '<div class="table-wrap"><table><thead><tr><th scope="col">ID</th><th scope="col">Student</th>' +
      '<th scope="col">Saved score</th><th scope="col">New score (0-100)</th><th scope="col">Remove</th></tr></thead>' +
      "<tbody>" + rows + "</tbody></table></div>" +
      '<div class="form-actions"><button type="button" class="btn btn-primary" id="saveGrades">Save all scores</button></div>';

    document.getElementById("saveGrades").onclick = function () { GradeForm.save(container, subject, cohort); };

    // Clear button removes one saved grade
    container.onclick = function (event) {
      var id = event.target.getAttribute("data-clear");
      if (!id) { return; }
      DB.remove(DB_KEYS.grades, function (g) { return g.studentId === id && g.subject === subject; });
      UI.flash("Score cleared for " + UI.findStudent(id).name + ".", "ok");
      GradeForm.render(container, subject, cohort);
    };
  },

  // Validate every box first, then write all valid scores at once
  save: function (container, subject, cohort) {
    var inputs = container.querySelectorAll("input[data-score]");
    var updates = [];
    var bad = 0;

    for (var i = 0; i < inputs.length; i++) {
      var box = inputs[i];
      box.classList.remove("invalid");
      var raw = box.value.trim();
      if (raw === "") { continue; }
      var n = Number(raw);
      if (isNaN(n) || n < 0 || n > 100) {
        box.classList.add("invalid");
        bad++;
        continue;
      }
      updates.push({ studentId: box.getAttribute("data-score"), subject: subject, score: n });
    }

    if (bad > 0) {
      UI.flash(bad + " score(s) are outside 0 to 100. Fix the highlighted boxes; nothing was saved.", "error");
      return;
    }
    if (updates.length === 0) {
      UI.flash("Type at least one score before saving.", "error");
      return;
    }

    var all = DB.get(DB_KEYS.grades, []).filter(function (g) {
      if (g.subject !== subject) { return true; }
      return !updates.some(function (u) { return u.studentId === g.studentId; });
    });
    DB.set(DB_KEYS.grades, all.concat(updates));
    UI.flash("Saved " + updates.length + " score(s) for " + subject + ", " + cohort + ".", "ok");
    GradeForm.render(container, subject, cohort);
  }
};


/* =====================================================================
   5f. ADMIN GRADES PAGE (admin/grades.html)
   Picks subject and cohort, then hands off to GradeForm.
   ===================================================================== */

function initAdminGrades() {
  UI.fillSelect(document.getElementById("gSubject"), DB.get(DB_KEYS.subjects, []), "Choose a subject");
  UI.fillSelect(document.getElementById("gCohort"), COHORTS, "Choose a cohort");

  document.getElementById("loadBtn").addEventListener("click", function () {
    var subject = document.getElementById("gSubject").value;
    var cohort = document.getElementById("gCohort").value;
    if (subject === "" || cohort === "") {
      UI.flash("Choose both a subject and a cohort first.", "error");
      return;
    }
    document.getElementById("flash").hidden = true;
    GradeForm.render(document.getElementById("gradeArea"), subject, cohort);
  });
}


/* =====================================================================
   5g. ADMIN DASHBOARD (admin/dashboard.html)
   Totals and latest contact messages.
   ===================================================================== */

function initAdminDashboard() {
  var user = Auth.current();
  document.getElementById("welcome").textContent = "Signed in as " + user.name + ".";

  var ledger = DB.get(DB_KEYS.ledger, []);
  var collected = 0, owed = 0;
  ledger.forEach(function (rec) {
    collected += rec.paid;
    owed += Math.max(rec.tuition - rec.paid, 0);
  });

  var messages = DB.get(DB_KEYS.messages, []);
  document.getElementById("dStudents").textContent = DB.get(DB_KEYS.students, []).length;
  document.getElementById("dCollected").textContent = UI.money(collected);
  document.getElementById("dBalance").textContent = UI.money(owed);
  document.getElementById("dMessages").textContent = messages.length;

  var list = document.getElementById("messageList");
  if (messages.length === 0) {
    list.innerHTML = "<li>No messages yet. Messages sent from the Contact Us page appear here.</li>";
    return;
  }
  list.innerHTML = messages.slice(-5).reverse().map(function (m) {
    return '<li><span class="notice-date">' + UI.esc(new Date(m.date).toLocaleString("en-JM")) +
      " - " + UI.esc(m.topic) + "</span><strong>" + UI.esc(m.name) + "</strong> (" + UI.esc(m.email) +
      ")<br>" + UI.esc(m.message) + "</li>";
  }).join("");
}


/* =====================================================================
   5h. FINANCIAL LEDGER (admin/ledger.html)
   Status rule (getFeeStatus above): Paid, Pending (part paid) or
   Outstanding (nothing paid). The changed row flashes after each update,
   and the table redraws if another tab edits the data (storage event).
   ===================================================================== */

function initLedger() {
  fillStudentSelects();
  document.getElementById("payForm").addEventListener("submit", recordPayment);
  document.getElementById("tuitionForm").addEventListener("submit", saveTuition);
  document.getElementById("tuiStudent").addEventListener("change", showCurrentTuition);

  // Real-time refresh when another tab changes the ledger
  window.addEventListener("storage", function () { drawLedger(null); });

  showCurrentTuition();
  drawLedger(null);
}

function fillStudentSelects() {
  var options = DB.get(DB_KEYS.students, []).map(function (s) {
    return { value: s.id, label: s.id + " - " + s.name };
  });
  UI.fillSelect(document.getElementById("payStudent"), options, "Choose a student");
  UI.fillSelect(document.getElementById("tuiStudent"), options, "Choose a student");
}

function showCurrentTuition() {
  var id = document.getElementById("tuiStudent").value;
  var rec = id === "" ? null : UI.findLedger(id);
  document.getElementById("tuiAmount").value = rec ? rec.tuition : "";
}

function recordPayment(event) {
  event.preventDefault();
  var id = document.getElementById("payStudent").value;
  var amount = Number(document.getElementById("payAmount").value);
  if (id === "") { UI.flash("Choose a student first.", "error"); return; }
  if (isNaN(amount) || amount <= 0) { UI.flash("Enter a payment greater than zero.", "error"); return; }

  var rec = UI.findLedger(id);
  var balance = rec.tuition - rec.paid;
  if (amount > balance) {
    UI.flash("That is more than the balance of " + UI.money(Math.max(balance, 0)) + ". Enter a smaller amount.", "error");
    return;
  }

  var before = getFeeStatus(rec);
  rec.paid = Math.round((rec.paid + amount) * 100) / 100;
  DB.update(DB_KEYS.ledger, function (l) { return l.studentId === id; }, rec);
  DB.add(DB_KEYS.transactions, { id: "P" + Date.now(), studentId: id, amount: amount, date: new Date().toISOString() });

  var after = getFeeStatus(rec);
  var note = before === after ? "" : " Status changed from " + before + " to " + after + ".";
  UI.flash("Recorded " + UI.money(amount) + " for " + UI.findStudent(id).name + "." + note, "ok");
  document.getElementById("payAmount").value = "";
  drawLedger(id);
}

function saveTuition(event) {
  event.preventDefault();
  var id = document.getElementById("tuiStudent").value;
  var amount = Number(document.getElementById("tuiAmount").value);
  if (id === "") { UI.flash("Choose a student first.", "error"); return; }
  if (isNaN(amount) || amount < 0 || document.getElementById("tuiAmount").value === "") {
    UI.flash("Enter a tuition amount of zero or more.", "error");
    return;
  }
  var rec = UI.findLedger(id);
  rec.tuition = amount;
  DB.update(DB_KEYS.ledger, function (l) { return l.studentId === id; }, rec);
  UI.flash("Tuition for " + UI.findStudent(id).name + " is now " + UI.money(amount) + ".", "ok");
  drawLedger(id);
}

// Redraw the table; flashId is the student whose row should flash
function drawLedger(flashId) {
  var students = DB.get(DB_KEYS.students, []);
  var body = document.getElementById("ledgerRows");
  var totalTuition = 0, totalPaid = 0;

  if (students.length === 0) {
    body.innerHTML = '<tr><td colspan="6">No students yet. Register students first.</td></tr>';
  } else {
    body.innerHTML = students.map(function (s) {
      var rec = UI.findLedger(s.id) || { tuition: 0, paid: 0 };
      totalTuition += rec.tuition;
      totalPaid += rec.paid;
      var status = getFeeStatus(rec);
      return '<tr class="' + (s.id === flashId ? "flash-row" : "") + '"><td>' + UI.esc(s.id) + "</td><td>" + UI.esc(s.name) +
        "</td><td>" + UI.money(rec.tuition) + "</td><td>" + UI.money(rec.paid) + "</td><td>" +
        UI.money(Math.max(rec.tuition - rec.paid, 0)) + "</td><td>" + UI.badge(status) + "</td></tr>";
    }).join("");
  }

  document.getElementById("totals").innerHTML =
    "<span>Total tuition: <strong>" + UI.money(totalTuition) + "</strong></span>" +
    "<span>Collected: <strong>" + UI.money(totalPaid) + "</strong></span>" +
    "<span>Still owed: <strong>" + UI.money(Math.max(totalTuition - totalPaid, 0)) + "</strong></span>";

  var txs = DB.get(DB_KEYS.transactions, []).slice(-8).reverse();
  var txBody = document.getElementById("txRows");
  if (txs.length === 0) {
    txBody.innerHTML = '<tr><td colspan="3">No payments recorded in this session yet.</td></tr>';
  } else {
    txBody.innerHTML = txs.map(function (t) {
      var s = UI.findStudent(t.studentId);
      return "<tr><td>" + UI.esc(new Date(t.date).toLocaleString("en-JM")) + "</td><td>" +
        UI.esc(s ? s.name : t.studentId) + "</td><td>" + UI.money(t.amount) + "</td></tr>";
    }).join("");
  }
}


/* =====================================================================
   5i. REPORT CARD (report-card.html)
   Gathers one student's grade records, works out the average, overall
   letter grade and class position among cohort mates, then draws a
   printable card.
   Scale: A 80+, B 70-79, C 60-69, D 50-59, F below 50 (see UI.letter).
   ===================================================================== */

function initReportCard() {
  var options = DB.get(DB_KEYS.students, []).map(function (s) {
    return { value: s.id, label: s.name + " (" + s.cohort + ")" };
  });
  UI.fillSelect(document.getElementById("rcStudent"), options, "Choose a student");

  document.getElementById("makeBtn").addEventListener("click", function () {
    var id = document.getElementById("rcStudent").value;
    if (id === "") { UI.flash("Choose a student first.", "error"); return; }
    document.getElementById("flash").hidden = true;
    drawCard(id);
  });
}

// Position of a student among cohort mates, ranked by average (1 = highest)
function classPosition(student) {
  var mates = DB.get(DB_KEYS.students, []).filter(function (s) { return s.cohort === student.cohort; });
  var averages = [];
  mates.forEach(function (m) {
    var avg = UI.average(UI.gradesFor(m.id));
    if (avg !== null) { averages.push({ id: m.id, avg: avg }); }
  });
  var mine = UI.average(UI.gradesFor(student.id));
  if (mine === null) { return null; }
  var better = averages.filter(function (a) { return a.avg > mine; }).length;
  return { place: better + 1, outOf: averages.length };
}

function ordinal(n) {
  var rest = n % 100;
  if (rest >= 11 && rest <= 13) { return n + "th"; }
  var endings = { 1: "st", 2: "nd", 3: "rd" };
  return n + (endings[n % 10] || "th");
}

function drawCard(id) {
  var s = UI.findStudent(id);
  var grades = UI.gradesFor(id);
  var area = document.getElementById("cardArea");

  var head =
    '<article class="report-card"><header><h2>Windward Road Primary School</h2>' +
    "<p>143 Windward Rd, Kingston, Jamaica</p><p><strong>Student report card</strong></p></header>" +
    '<div class="report-meta"><span><strong>Name:</strong> ' + UI.esc(s.name) + "</span>" +
    "<span><strong>ID:</strong> " + UI.esc(s.id) + "</span>" +
    "<span><strong>Cohort:</strong> " + UI.esc(s.cohort) + "</span>" +
    "<span><strong>Semester:</strong> " + UI.esc(s.semester) + "</span>" +
    "<span><strong>Guardian:</strong> " + UI.esc(s.guardian) + "</span></div>";

  if (grades.length === 0) {
    area.innerHTML = head + "<p>No grades have been entered for this student yet.</p></article>";
    return;
  }

  var rows = grades.map(function (g) {
    return "<tr><td>" + UI.esc(g.subject) + "</td><td>" + g.score + "</td><td>" + UI.letter(g.score) +
      "</td><td>" + UI.remark(g.score) + "</td></tr>";
  }).join("");

  var avg = UI.average(grades);
  var pos = classPosition(s);

  area.innerHTML = head +
    '<div class="table-wrap"><table><thead><tr><th scope="col">Subject</th><th scope="col">Score</th><th scope="col">Grade</th><th scope="col">Remark</th></tr></thead><tbody>' +
    rows + "</tbody></table></div>" +
    '<div class="summary-row"><span>Subjects graded: <strong>' + grades.length + "</strong></span>" +
    "<span>Average: <strong>" + avg.toFixed(1) + "%</strong></span>" +
    "<span>Overall grade: <strong>" + UI.letter(avg) + " (" + UI.remark(avg) + ")</strong></span>" +
    "<span>Class position: <strong>" + (pos ? ordinal(pos.place) + " of " + pos.outOf : "n/a") + "</strong></span></div>" +
    '<div class="signature-row"><span>Class teacher</span><span>Principal</span></div>' +
    '<div class="form-actions no-print"><button type="button" class="btn btn-secondary" id="printBtn">Print report card</button></div></article>';

  document.getElementById("printBtn").addEventListener("click", function () { window.print(); });
}


/* =====================================================================
   5j. TEACHER SUBJECTS (teacher/subjects.html)
   Multi-step curriculum filter for teachers. Subject first (only the
   teacher's own subjects), then cohort, then the choice is saved in
   sessionStorage and grade-entry.html loads the student list.
   ===================================================================== */

var SELECTION_KEY = "wrps_selection";
var chosenSubject = "";
var chosenCohort = "";

function initTeacherSubjects() {
  var teacher = findTeacher(Auth.current());
  var subjects = teacher ? teacher.subjects : [];
  var box = document.getElementById("subjectChoices");

  if (subjects.length === 0) {
    box.innerHTML = "<p>No subjects are assigned to your account yet. Ask the administrator.</p>";
    return;
  }

  subjects.forEach(function (name) {
    box.appendChild(makeChoice(name, function (btn) {
      chosenSubject = name;
      chosenCohort = "";
      markPressed(box, btn);
      document.getElementById("cohortPanel").hidden = false;
      document.getElementById("loadPanel").hidden = true;
      setStep(2);
    }));
  });

  var cohortBox = document.getElementById("cohortChoices");
  COHORTS.forEach(function (name) {
    cohortBox.appendChild(makeChoice(name, function (btn) {
      chosenCohort = name;
      markPressed(cohortBox, btn);
      document.getElementById("selectionText").textContent = chosenSubject + " for " + chosenCohort + ".";
      document.getElementById("loadPanel").hidden = false;
      setStep(3);
    }));
  });

  document.getElementById("loadBtn").addEventListener("click", function () {
    sessionStorage.setItem(SELECTION_KEY, JSON.stringify({ subject: chosenSubject, cohort: chosenCohort }));
    window.location.href = "grade-entry.html";
  });
}

function findTeacher(user) {
  var list = DB.get(DB_KEYS.teachers, []);
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === user.teacherId) { return list[i]; }
  }
  return null;
}

function makeChoice(label, onPick) {
  var btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  btn.setAttribute("aria-pressed", "false");
  btn.addEventListener("click", function () { onPick(btn); });
  return btn;
}

function markPressed(container, active) {
  var all = container.querySelectorAll("button");
  for (var i = 0; i < all.length; i++) { all[i].setAttribute("aria-pressed", "false"); }
  active.setAttribute("aria-pressed", "true");
}

// Update the progress pills
function setStep(n) {
  for (var i = 1; i <= 3; i++) {
    var li = document.getElementById("step" + i);
    li.className = i < n ? "done" : (i === n ? "active" : "");
  }
}


/* =====================================================================
   5k. TEACHER GRADE ENTRY (teacher/grade-entry.html)
   Reads the subject and cohort chosen on subjects.html and checks the
   subject really belongs to this teacher before showing the batch entry
   table.
   ===================================================================== */

function initTeacherGrades() {
  var choice = null;
  try { choice = JSON.parse(sessionStorage.getItem("wrps_selection")); } catch (err) { choice = null; }
  if (!choice || !choice.subject || !choice.cohort) {
    window.location.href = "subjects.html";
    return;
  }

  var user = Auth.current();
  var teachers = DB.get(DB_KEYS.teachers, []);
  var mine = teachers.filter(function (t) { return t.id === user.teacherId; })[0];
  if (!mine || mine.subjects.indexOf(choice.subject) === -1) {
    window.location.href = "subjects.html";
    return;
  }

  document.getElementById("selectionLine").textContent = choice.subject + " for " + choice.cohort + ".";
  GradeForm.render(document.getElementById("gradeArea"), choice.subject, choice.cohort);
}


/* =====================================================================
   5l. VIEWER SEARCH (viewer/search.html)
   Read-only universal search. Shows each match's profile, grades and fee
   statement. There are no editing controls on this page.
   ===================================================================== */

function initViewerSearch() {
  var box = document.getElementById("q");
  box.addEventListener("input", function () { drawResults(box.value); });
  drawResults("");
}

function drawResults(query) {
  var needle = query.trim().toLowerCase();
  var matches = DB.get(DB_KEYS.students, []).filter(function (s) {
    var text = (s.id + " " + s.name + " " + s.cohort + " " + s.semester + " " + s.guardian).toLowerCase();
    return text.indexOf(needle) !== -1;
  });

  document.getElementById("resultCount").textContent = matches.length + " student(s) found.";
  var area = document.getElementById("results");
  if (matches.length === 0) {
    area.innerHTML = '<p class="panel">No student matches that search. Try a different name or ID.</p>';
    return;
  }
  area.innerHTML = matches.map(studentCard).join("");
}

function studentCard(s) {
  var grades = UI.gradesFor(s.id);
  var gradeHtml = "<p>No grades recorded yet.</p>";
  if (grades.length > 0) {
    var avg = UI.average(grades);
    gradeHtml = '<div class="table-wrap"><table><thead><tr><th scope="col">Subject</th><th scope="col">Score</th><th scope="col">Grade</th></tr></thead><tbody>' +
      grades.map(function (g) {
        return "<tr><td>" + UI.esc(g.subject) + "</td><td>" + g.score + "</td><td>" + UI.letter(g.score) + "</td></tr>";
      }).join("") + "</tbody></table></div><p>Average: <strong>" + avg.toFixed(1) + "%</strong></p>";
  }

  var rec = UI.findLedger(s.id);
  var feeHtml = "<p>No fee record found.</p>";
  if (rec) {
    feeHtml = "<p>Tuition " + UI.money(rec.tuition) + ", paid " + UI.money(rec.paid) + ", balance " +
      UI.money(Math.max(rec.tuition - rec.paid, 0)) + " " + UI.badge(getFeeStatus(rec)) + "</p>";
  }

  return '<article class="panel"><h3>' + UI.esc(s.name) + " <small>(" + UI.esc(s.id) + ")</small></h3>" +
    "<p>" + UI.esc(s.cohort) + ", " + UI.esc(s.semester) + ". Guardian: " + UI.esc(s.guardian) + ".</p>" +
    "<h4>Grades</h4>" + gradeHtml + "<h4>Fee statement</h4>" + feeHtml + "</article>";
}


/* =====================================================================
   5m. VIEWER REPORTS (viewer/reports.html)
   Read-only report viewer. Two reports (grades, fees) with filters and a
   simple bar for each row. Nothing on this page writes to storage.
   ===================================================================== */

function initViewerReports() {
  UI.fillSelect(document.getElementById("rCohort"), COHORTS, "All cohorts");
  UI.fillSelect(document.getElementById("rSubject"), DB.get(DB_KEYS.subjects, []), "All subjects");

  ["rType", "rCohort", "rSubject", "rStatus"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", drawReport);
  });
  document.getElementById("printBtn").addEventListener("click", function () { window.print(); });
  drawReport();
}

function barHtml(percent) {
  var width = Math.max(0, Math.min(100, percent));
  var level = width < 50 ? "low" : (width < 70 ? "mid" : "");
  return '<span class="bar ' + level + '" role="img" aria-label="' + Math.round(width) + ' percent"><i style="width:' + width + '%"></i></span>';
}

function drawReport() {
  var type = document.getElementById("rType").value;
  var cohort = document.getElementById("rCohort").value;
  document.getElementById("subjectField").hidden = type !== "grades";
  document.getElementById("statusField").hidden = type !== "fees";

  var students = DB.get(DB_KEYS.students, []).filter(function (s) { return cohort === "" || s.cohort === cohort; });
  if (type === "grades") { gradesReport(students); } else { feesReport(students); }
}

function gradesReport(students) {
  var subject = document.getElementById("rSubject").value;
  var rows = [];
  students.forEach(function (s) {
    UI.gradesFor(s.id).forEach(function (g) {
      if (subject === "" || g.subject === subject) { rows.push({ student: s, grade: g }); }
    });
  });

  document.getElementById("reportHead").innerHTML =
    '<tr><th scope="col">Student</th><th scope="col">Cohort</th><th scope="col">Subject</th><th scope="col">Score</th><th scope="col">Grade</th><th scope="col">Chart</th></tr>';
  document.getElementById("reportBody").innerHTML = rows.length === 0
    ? '<tr><td colspan="6">No grades match these filters.</td></tr>'
    : rows.map(function (r) {
        return "<tr><td>" + UI.esc(r.student.name) + "</td><td>" + UI.esc(r.student.cohort) + "</td><td>" +
          UI.esc(r.grade.subject) + "</td><td>" + r.grade.score + "</td><td>" + UI.letter(r.grade.score) +
          "</td><td>" + barHtml(r.grade.score) + "</td></tr>";
      }).join("");

  var scores = rows.map(function (r) { return r.grade }).map(function (g) { return g.score; });
  var total = scores.reduce(function (a, b) { return a + b; }, 0);
  document.getElementById("reportSummary").innerHTML = "<span>Records: <strong>" + rows.length + "</strong></span>" +
    (rows.length ? "<span>Average: <strong>" + (total / rows.length).toFixed(1) + "%</strong></span>" +
      "<span>Highest: <strong>" + Math.max.apply(null, scores) + "</strong></span>" +
      "<span>Lowest: <strong>" + Math.min.apply(null, scores) + "</strong></span>" : "");
}

function feesReport(students) {
  var status = document.getElementById("rStatus").value;
  var rows = [];
  students.forEach(function (s) {
    var rec = UI.findLedger(s.id);
    if (rec && (status === "" || getFeeStatus(rec) === status)) { rows.push({ student: s, rec: rec }); }
  });

  document.getElementById("reportHead").innerHTML =
    '<tr><th scope="col">Student</th><th scope="col">Cohort</th><th scope="col">Tuition</th><th scope="col">Paid</th><th scope="col">Balance</th><th scope="col">Status</th><th scope="col">Paid so far</th></tr>';
  document.getElementById("reportBody").innerHTML = rows.length === 0
    ? '<tr><td colspan="7">No fee records match these filters.</td></tr>'
    : rows.map(function (r) {
        var percent = r.rec.tuition === 0 ? 100 : (r.rec.paid / r.rec.tuition) * 100;
        return "<tr><td>" + UI.esc(r.student.name) + "</td><td>" + UI.esc(r.student.cohort) + "</td><td>" +
          UI.money(r.rec.tuition) + "</td><td>" + UI.money(r.rec.paid) + "</td><td>" +
          UI.money(Math.max(r.rec.tuition - r.rec.paid, 0)) + "</td><td>" + UI.badge(getFeeStatus(r.rec)) +
          "</td><td>" + barHtml(percent) + "</td></tr>";
      }).join("");

  var tuition = 0, paid = 0;
  rows.forEach(function (r) { tuition += r.rec.tuition; paid += r.rec.paid; });
  document.getElementById("reportSummary").innerHTML = "<span>Accounts: <strong>" + rows.length + "</strong></span>" +
    "<span>Tuition: <strong>" + UI.money(tuition) + "</strong></span>" +
    "<span>Collected: <strong>" + UI.money(paid) + "</strong></span>" +
    "<span>Still owed: <strong>" + UI.money(Math.max(tuition - paid, 0)) + "</strong></span>";
}


/* =====================================================================
   6. ROUTER
   One DOMContentLoaded handler for the whole site. It works out which
   page is open, checks the role guard, then runs only that page's code.

   Page name comes from <body data-page="..."> if present, otherwise from
   the file name (admin/ledger.html -> "ledger"). Edit PAGES and
   PAGE_ROLES below if your file names differ.

   Guard: if the page's <body> has data-roles, the guard in section 3
   already handled it (window.GUARD_FAILED). PAGE_ROLES is the fallback
   for pages without data-roles.
   ===================================================================== */

var PAGES = {
  "login": initLogin,
  "contact": initContact,
  "about": initAbout,
  "students": initStudents,
  "grades": initAdminGrades,
  "dashboard": initAdminDashboard,
  "ledger": initLedger,
  "report-card": initReportCard,
  "subjects": initTeacherSubjects,
  "grade-entry": initTeacherGrades,
  "search": initViewerSearch,
  "reports": initViewerReports
};

// Pages that need a signed-in user (any page not listed here is public)
var PAGE_ROLES = {
  "students": ["admin"],
  "grades": ["admin"],
  "dashboard": ["admin"],
  "ledger": ["admin"],
  "report-card": ["admin", "teacher"],
  "subjects": ["teacher"],
  "grade-entry": ["teacher"],
  "search": ["viewer", "teacher", "admin"],
  "reports": ["viewer", "teacher", "admin"]
};

function currentPage() {
  var fromBody = document.body.getAttribute("data-page");
  if (fromBody) { return fromBody; }
  var file = window.location.pathname.split("/").pop() || "index.html";
  return file.replace(".html", "");
}

// "" for pages in the root folder, "../" for pages in a subfolder
function rootPath() {
  var fromBody = document.body.getAttribute("data-root");
  if (fromBody !== null) { return fromBody; }
  return /\/(admin|teacher|viewer)\//.test(window.location.pathname) ? "../" : "";
}

document.addEventListener("DOMContentLoaded", function () {
  // Parts every page shares
  setupMenuToggle();
  showStats();
  showNotices();
  setFooterYear();
  Auth.updateNav("navAuth", rootPath());

  var page = currentPage();

  // Role guard: data-roles on <body> (section 3) wins, else PAGE_ROLES
  if (window.GUARD_FAILED) { return; }
  var allowed = PAGE_ROLES[page];
  if (!document.body.getAttribute("data-roles") && allowed && Auth.requireRole(allowed, rootPath()) === null) {
    window.GUARD_FAILED = true;
    return;
  }

  // Run this page's code, if it has any
  if (PAGES[page]) { PAGES[page](); }
});
