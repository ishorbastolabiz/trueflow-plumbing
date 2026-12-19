// ===== Footer year =====
document.getElementById("year").textContent = new Date().getFullYear();

// ===== Phone menu =====
const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.getElementById("site-nav");

function setMenu(open) {
  siteNav.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
}

navToggle.addEventListener("click", () => {
  setMenu(!siteNav.classList.contains("open"));
});

siteNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

// Close when the visitor clicks or tabs somewhere outside the header
["click", "focusin"].forEach((type) => {
  document.addEventListener(type, (event) => {
    if (!event.target.closest(".site-header")) setMenu(false);
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && siteNav.classList.contains("open")) {
    setMenu(false);
    navToggle.focus();
  }
});

// ===== Booking form =====
const form = document.getElementById("booking-form");
const thanks = document.getElementById("thanks");
const formError = document.getElementById("form-error");
const urgentNote = document.getElementById("urgent-note");
const dateInput = document.getElementById("date");
const submitButton = form.querySelector("button[type=submit]");
const sendStatus = document.getElementById("send-status");
const prefillNote = document.getElementById("prefill-note");
const submitText = submitButton.textContent;
const checkedFields = ["name", "phone", "email", "service", "address", "date"].map(
  (id) => document.getElementById(id)
);

// We show our own messages instead of the browser's pop-ups
form.noValidate = true;

// Today as YYYY-MM-DD in the visitor's own time zone
function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

dateInput.min = today();

function isSunday(dateText) {
  return new Date(`${dateText}T00:00`).getDay() === 0;
}

dateInput.addEventListener("blur", () => checkField(dateInput));

function updateUrgentNote() {
  urgentNote.hidden = form.elements.urgency.value !== "emergency";
}

form.querySelectorAll("[name=urgency]").forEach((radio) => {
  radio.addEventListener("change", () => {
    updateUrgentNote();
    // Sundays are fine for emergencies only, so check the date again
    if (dateInput.value) checkField(dateInput);
  });
});

// The browser can restore an earlier choice when you reload or go back
window.addEventListener("pageshow", updateUrgentNote);

function showForm() {
  thanks.hidden = true;
  form.hidden = false;
}

// Service cards fill in the matching part of the form, then say so
document.querySelectorAll("[data-service]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showForm();
    form.elements.service.value = link.dataset.service;
    form.elements.urgency.value = "normal";
    updateUrgentNote();
    checkField(form.elements.service);

    prefillNote.textContent = `We’ve selected “${link.dataset.service}” for you. Just add your name and phone number.`;
    prefillNote.hidden = false;
    // Moving focus here makes screen readers read the note, and Tab goes to the first field
    prefillNote.focus({ preventScroll: true });
    form.parentElement.scrollIntoView();
  });
});

form.elements.service.addEventListener("change", () => {
  prefillNote.hidden = true;
  if (form.elements.service.value === "Emergency repairs") {
    form.elements.urgency.value = "emergency";
    updateUrgentNote();
  }
});

const emptyMessages = {
  name: "Please enter your name.",
  phone: "Please enter your phone number.",
  service: "Please choose a service.",
};

// Returns an error message, or "" when the field is fine
function getError(field) {
  const value = field.value.trim();

  // A half-typed date looks empty, so check for that first
  if (field.validity.badInput) return "Please enter a full, valid date.";
  if (!value) return field.required ? emptyMessages[field.id] : "";
  if (field.id === "email" && !field.validity.valid) {
    return "Please enter a valid email, like name@example.com.";
  }
  if (field.id === "phone" && value.replace(/\D/g, "").length < 10) {
    return "Please enter a phone number with at least 10 digits.";
  }
  if (field.id === "date" && value < today()) {
    return "Please choose today or a later date.";
  }
  if (field.id === "date" && form.elements.urgency.value !== "emergency" && isSunday(value)) {
    return "We’re closed on Sundays except for emergencies. Please choose another day.";
  }
  return "";
}

function checkField(field) {
  const message = getError(field);
  document.getElementById(`${field.id}-error`).textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
  return !message;
}

// Once a field is marked wrong, update it as the visitor fixes it
checkedFields.forEach((field) => {
  field.addEventListener("input", () => {
    if (field.hasAttribute("aria-invalid")) checkField(field);
  });
});

function showFormError(message) {
  const link = document.createElement("a");
  link.href = "tel:+15195550142";
  link.textContent = "(519) 555-0142";
  formError.replaceChildren(`${message} Please try again, or call `, link, ".");
}

// The button stays focusable while sending, so keyboard users keep their place
let sending = false;

function setSending(on) {
  sending = on;
  submitButton.setAttribute("aria-disabled", String(on));
  submitButton.textContent = on ? "Sending…" : submitText;
  sendStatus.textContent = on ? "Sending your request…" : "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (sending) return;
  formError.textContent = "";

  const invalidFields = checkedFields.filter((field) => !checkField(field));
  if (invalidFields.length > 0) {
    invalidFields[0].focus();
    return;
  }

  setSending(true);

  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });

    if (response.ok) {
      form.reset();
      prefillNote.hidden = true;
      updateUrgentNote();
      form.hidden = true;
      thanks.hidden = false;
      thanks.focus({ preventScroll: true });
      thanks.scrollIntoView({ block: "center" });
    } else {
      showFormError("Sorry, we couldn’t send your request.");
    }
  } catch {
    showFormError("We couldn’t connect, so your request wasn’t sent.");
  } finally {
    setSending(false);
  }
});

document.getElementById("send-another").addEventListener("click", () => {
  showForm();
  form.elements.name.focus();
});
