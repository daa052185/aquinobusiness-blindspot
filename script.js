
/* ==========================================
   BUSINESS BLINDSPOT
   By the Aquino Family

   Foresight. Stability. Prosperity.

   Application Logic
   Version 1.1 | 2026
========================================== */

"use strict";

const $ = id => document.getElementById(id);

const storageKey = "blindspot-v1";

/* FINANCIAL INPUTS */

const fields = {

  bank: "Bank Balance",

  payroll: "Upcoming Payroll",

  tax: "Tax Reserves",

  rent: "Rent & Utilities",

  other: "Other Obligations",

  reserve: "Emergency Reserve"

};

/* DEFAULT APPLICATION STATE */

function freshState() {

  return {

    business: "",

    horizon: 14,

    finance: Object.fromEntries(

      Object.keys(fields).map(key => [key, ""])

    ),

    deadlines: [],

    invoices: []

  };

}

let state = freshState();

/* DATE VALIDATION */

function validDate(date) {

  return (

    typeof date === "string" &&

    /^\d{4}-\d{2}-\d{2}$/.test(date) &&

    !isNaN(Date.parse(date)) &&

    new Date(date).toISOString().slice(0, 10) === date

  );

}

/* FINANCIAL VALUE VALIDATION */

function validAmount(value) {

  return (

    typeof value === "number" &&

    Number.isFinite(value) &&

    value >= 0 &&

    value <= 1000000000000

  );

}

/* BACKUP DATA VALIDATION */

function validState(data) {

  return (

    data &&

    typeof data.business === "string" &&

    [7, 14, 30].includes(data.horizon) &&

    data.finance &&

    Object.keys(fields).every(key =>

      data.finance[key] === "" ||

      validAmount(data.finance[key])

    ) &&

    Array.isArray(data.deadlines) &&

    Array.isArray(data.invoices) &&

    data.deadlines.every(item =>

      item &&

      typeof item.name === "string" &&

      typeof item.category === "string" &&

      validDate(item.date) &&

      typeof item.done === "boolean"

    ) &&

    data.invoices.every(item =>

      item &&

      typeof item.vendor === "string" &&

      typeof item.number === "string" &&

      validDate(item.date) &&

      validAmount(item.amount) &&

      item.amount > 0 &&

      typeof item.paid === "boolean"

    )

  );

}

/* LOAD SAVED DATA */

try {

  const saved = JSON.parse(

    localStorage.getItem(storageKey)

  );

  if (validState(saved)) {

    state = saved;

  }

} catch (error) {

  $("message").textContent =

    "Saved information could not be loaded.";

}

/* AUTOMATIC DATA SAVING */

function save() {

  try {

    localStorage.setItem(

      storageKey,

      JSON.stringify(state)

    );

  } catch (error) {

    $("message").textContent =

      "Browser storage unavailable. Export a backup.";

  }

}

/* CURRENCY FORMATTING */

function money(number) {

  return number.toLocaleString("en-US", {

    style: "currency",

    currency: "USD"

  });

}

/* CONVERT MONEY TO CENTS */

function cents(number) {

  return Math.round(Number(number || 0) * 100);

}

/* NORMALIZE TEXT FOR DUPLICATE DETECTION */

function normalize(text) {

  return text

    .trim()

    .toLowerCase()

    .replace(/\s+/g, " ");

}

/* DATE FUNCTIONS */

function today() {

  const date = new Date();

  return Date.UTC(

    date.getFullYear(),

    date.getMonth(),

    date.getDate()

  );

}

function daysUntil(date) {

  return Math.round(

    (Date.parse(date) - today()) / 86400000

  );

}

function futureDate(numberOfDays) {

  return new Date(

    today() + numberOfDays * 86400000

  ).toISOString().slice(0, 10);

}

function formatDate(date) {

  return new Date(date + "T12:00:00")

    .toLocaleDateString("en-US", {

      month: "short",

      day: "numeric",

      year: "numeric"

    });

}

/* CREATE FINANCIAL INPUT FIELDS */

for (const [key, label] of Object.entries(fields)) {

  const wrapper = document.createElement("label");

  wrapper.textContent = label + " ($)";

  const input = document.createElement("input");

  input.type = "number";

  input.min = "0";

  input.max = "1000000000000";

  input.step = "0.01";

  input.id = "f-" + key;

  input.placeholder = "0.00";

  input.addEventListener("input", () => {

    state.finance[key] =

      input.value === "" ||

      !input.validity.valid

        ? ""

        : Number(input.value);

    save();

    render();

  });

  wrapper.append(input);

  $("financeFields").append(wrapper);

}

/* SYNCHRONIZE APPLICATION STATE */

function sync() {

  $("business").value = state.business;

  $("horizon").value = state.horizon;

  for (const key in fields) {

    $("f-" + key).value = state.finance[key];

  }

  render();

}

/* BUSINESS NAME */

$("business").oninput = event => {

  state.business = event.target.value;

  save();

};

/* PLANNING HORIZON */

$("horizon").onchange = event => {

  state.horizon = Number(event.target.value);

  save();

  render();

};

/* CREATE TABLE ROWS */

function createRow(target, values, actions, statusClass) {

  const row = document.createElement("tr");

  values.forEach((value, index) => {

    const cell = document.createElement("td");

    cell.textContent = value;

    if (index === values.length - 1 && statusClass) {

      cell.className = statusClass;

    }

    row.append(cell);

  });

  const actionCell = document.createElement("td");

  for (const [label, action] of actions) {

    const button = document.createElement("button");

    button.type = "button";

    button.textContent = label;

    if (label === "Delete") {

      button.className = "danger-button";

    }

    button.onclick = () => {

      action();

      save();

      render();

    };

    actionCell.append(button);

  }

  row.append(actionCell);

  $(target).append(row);

}

/* EMPTY TABLE MESSAGE */

function emptyRow(target, columns, message) {

  const row = document.createElement("tr");

  const cell = document.createElement("td");

  cell.colSpan = columns;

  cell.className = "empty-row";

  cell.textContent = message;

  row.append(cell);

  $(target).append(row);

}

/* MAIN DASHBOARD ENGINE */

function render() {

  const alerts = [];

  function warn(text, critical = false) {

    alerts.push({

      text,

      critical

    });

  }

  const finance = state.finance;

  const horizon = state.horizon;

  const complete = Object.keys(fields).every(

    key => finance[key] !== ""

  );

  const bank = cents(finance.bank);

  /* CALCULATE FINANCIAL COMMITMENTS */

  const expenses = Object.keys(fields)

    .filter(key => key !== "bank")

    .reduce(

      (total, key) => total + cents(finance[key]),

      0

    );

  const unpaidInvoices = state.invoices

    .filter(invoice =>

      !invoice.paid &&

      daysUntil(invoice.date) <= horizon

    )

    .reduce(

      (total, invoice) =>

        total + cents(invoice.amount),

      0

    );

  const committed = expenses + unpaidInvoices;

  const available = bank - committed;

  /* FINANCIAL RISK DETECTION */

  if (complete && available < 0) {

    warn(

      "Cash shortfall detected: " +

      money(-available / 100) +

      " against your entered financial commitments.",

      true

    );

  } else if (

    complete &&

    bank > 0 &&

    available / bank < 0.10

  ) {

    warn(

      "Low cash flexibility: Less than 10% of " +

      "reported cash remains uncommitted."

    );

  } else if (complete && bank === 0) {

    warn(

      "No available bank balance has been reported.",

      true

    );

  }

  /* COMPLIANCE DEADLINE MONITORING */

  $("deadlineRows").replaceChildren();

  if (state.deadlines.length === 0) {

    emptyRow(

      "deadlineRows",

      5,

      "No compliance deadlines have been added."

    );

  }

  state.deadlines.forEach((item, index) => {

    const remaining = daysUntil(item.date);

    if (!item.done && remaining <= horizon) {

      warn(

        item.name +

        (

          remaining < 0

            ? " is overdue by " +

              Math.abs(remaining) + " day(s)."

            : remaining === 0

              ? " is due today."

              : " is due in " +

                remaining + " day(s)."

        ),

        remaining < 0

      );

    }

    let status;

    let statusClass = "";

    if (item.done) {

      status = "Complete";

      statusClass = "status-good";

    } else if (remaining < 0) {

      status = "Overdue";

      statusClass = "status-danger";

    } else if (remaining === 0) {

      status = "Due Today";

      statusClass = "status-warning";

    } else if (remaining <= horizon) {

      status = "Due Soon";

      statusClass = "status-warning";

    } else {

      status = "Upcoming";

    }

    createRow(

      "deadlineRows",

      [

        item.name,

        item.category,

        formatDate(item.date),

        status

      ],

      [

        [

          item.done ? "Reopen" : "Complete",

          () => item.done = !item.done

        ],

        [

          "Delete",

          () => {

            if (confirm("Delete this deadline?")) {

              state.deadlines.splice(index, 1);

            }

          }

        ]

      ],

      statusClass

    );

  });

  /* INVOICE MANAGEMENT */

  $("invoiceRows").replaceChildren();

  let totalUnpaid = 0;

  let totalOverdue = 0;

  let totalPaid = 0;

  const invoiceCounts = new Map();

  /* IDENTIFY DUPLICATE INVOICE NUMBERS */

  state.invoices.forEach(invoice => {

    const identifier = JSON.stringify([

      normalize(invoice.vendor),

      normalize(invoice.number)

    ]);

    invoiceCounts.set(

      identifier,

      (invoiceCounts.get(identifier) || 0) + 1

    );

  });

  const warnedDuplicates = new Set();

  if (state.invoices.length === 0) {

    emptyRow(

      "invoiceRows",

      6,

      "No vendor invoices have been added."

    );

  }

  state.invoices.forEach((invoice, index) => {

    const identifier = JSON.stringify([

      normalize(invoice.vendor),

      normalize(invoice.number)

    ]);

    const duplicate = invoiceCounts.get(identifier) > 1;

    /* DUPLICATE INVOICE WARNING */

    if (

      duplicate &&

      !warnedDuplicates.has(identifier)

    ) {

      warn(

        "Possible duplicate invoice: " +

        invoice.vendor + " / " +

        invoice.number +

        ". Verify all matching records before payment.",

        true

      );

      warnedDuplicates.add(identifier);

    }

    const remaining = daysUntil(invoice.date);

    /* INVOICE TOTALS */

    if (invoice.paid) {

      totalPaid += cents(invoice.amount);

    } else {

      totalUnpaid += cents(invoice.amount);

      if (remaining < 0) {

        totalOverdue += cents(invoice.amount);

      }

    }

    /* PAYMENT WARNINGS */

    if (!invoice.paid && remaining < 0) {

      warn(

        "Overdue invoice: " +

        invoice.vendor + " / " +

        invoice.number + " — " +

        money(invoice.amount),

        true

      );

    } else if (!invoice.paid && remaining <= 3) {

      warn(

        "Upcoming vendor payment: " +

        invoice.vendor + " — " +

        money(invoice.amount) +

        (

          remaining === 0

            ? " due today."

            : " due in " + remaining + " day(s)."

        )

      );

    }

    /* INVOICE STATUS */

    let status;

    let statusClass;

    if (duplicate) {

      status = invoice.paid

        ? "Paid / Duplicate?"

        : "Possible Duplicate";

      statusClass = "status-danger";

    } else if (invoice.paid) {

      status = "Paid";

      statusClass = "status-good";

    } else if (remaining < 0) {

      status = "Overdue";

      statusClass = "status-danger";

    } else if (remaining <= 3) {

      status = "Due Soon";

      statusClass = "status-warning";

    } else {

      status = "Unpaid";

      statusClass = "";

    }

    createRow(

      "invoiceRows",

      [

        invoice.vendor,

        invoice.number,

        money(invoice.amount),

        formatDate(invoice.date),

        status

      ],

      [

        [

          invoice.paid ? "Mark Unpaid" : "Mark Paid",

          () => {

            if (invoice.paid) {

              invoice.paid = false;

              return;

            }

            if (

              duplicate &&

              !confirm(

                "This invoice may be a duplicate. " +

                "Confirm that payment has been verified."

              )

            ) {

              return;

            }

            if (confirm(

              "Mark this invoice as paid? " +

              "Remember to update your bank balance."

            )) {

              invoice.paid = true;

            }

          }

        ],

        [

          "Delete",

          () => {

            if (confirm("Delete this invoice?")) {

              state.invoices.splice(index, 1);

            }

          }

        ]

      ],

      statusClass

    );

  });

  /* UPDATE INVOICE TOTALS */

  $("totalUnpaid").textContent =

    money(totalUnpaid / 100);

  $("totalOverdue").textContent =

    money(totalOverdue / 100);

  $("totalPaid").textContent =

    money(totalPaid / 100);

  /* BUSINESS HEALTH SCORE */

  const score = Math.max(

    0,

    100 - alerts.reduce(

      (total, alert) =>

        total + (alert.critical ? 20 : 8),

      0

    )

  );

  $("score").textContent =

    complete ? score + "/100" : "—";

  $("scoreBar").style.width =

    complete ? score + "%" : "0%";

  $("status").textContent =

    !complete

      ? "Complete all financial fields"

      : score >= 90

        ? "Few flagged risks"

        : score >= 70

          ? "Needs attention"

          : "High attention needed";

  $("scoreBar").style.background =

    score >= 90

      ? "#a6d5b5"

      : score >= 70

        ? "#e8c577"

        : "#f0a09b";

  /* UPDATE FINANCIAL DASHBOARD */

  $("cash").textContent =

    finance.bank === ""

      ? "—"

      : money(bank / 100);

  $("available").textContent =

    complete

      ? money(available / 100)

      : "—";

  $("available").className =

    !complete

      ? ""

      : available < 0

        ? "negative-value"

        : "positive-value";

  $("committed").textContent =

    money(committed / 100) +

    (complete ? "" : " (partial)");

  $("count").textContent = alerts.length;

  $("count").className =

    alerts.length > 0

      ? "negative-value"

      : "positive-value";

  /* CASH ALLOCATION CHART */

  if (complete && bank > 0) {

    const committedPercentage = Math.min(

      100,

      committed / bank * 100

    );

    const availablePercentage = Math.max(

      0,

      100 - committedPercentage

    );

    $("committedBar").style.width =

      committedPercentage + "%";

    $("availableBar").style.width =

      availablePercentage + "%";

    $("allocationMessage").textContent =

      available < 0

        ? "Commitments exceed reported cash by " +

          money(-available / 100) + "."

        : availablePercentage.toFixed(1) +

          "% of reported cash remains uncommitted.";

  } else {

    $("committedBar").style.width = "0%";

    $("availableBar").style.width = "0%";

    $("allocationMessage").textContent =

      !complete

        ? "Complete all financial fields to view cash allocation."

        : "A positive bank balance is required to display allocation.";

  }

  /* DISPLAY RISK WARNINGS */

  $("alerts").replaceChildren();

  alerts.sort(

    (a, b) => Number(b.critical) - Number(a.critical)

  );

  if (!complete) {

    alerts.unshift({

      text:

        "Enter all financial fields, including zeros " +

        "where applicable, to enable financial checks.",

      info: true

    });

  }

  if (state.deadlines.length === 0) {

    alerts.push({

      text:

        "No compliance deadlines have been entered. " +

        "Add relevant licenses, permits and renewals.",

      info: true

    });

  }

  if (state.invoices.length === 0) {

    alerts.push({

      text:

        "No invoices have been entered. " +

        "Invoice-related risks cannot be assessed.",

      info: true

    });

  }

  if (!alerts.length) {

    alerts.push({

      text:

        "No risks flagged by the current checks. " +

        "Continue monitoring your business regularly.",

      good: true

    });

  }

  for (const alert of alerts) {

    const element = document.createElement("div");

    element.className =

      "alert " +

      (

        alert.critical

          ? "critical"

          : alert.good

            ? "good"

            : alert.info

              ? "info"

              : ""

      );

    element.textContent = alert.text;

    $("alerts").append(element);

  }

}

/* ADD COMPLIANCE DEADLINE */

$("deadlineForm").onsubmit = event => {

  event.preventDefault();

  const data = Object.fromEntries(

    new FormData(event.target)

  );

  if (!data.name.trim() || !validDate(data.date)) {

    alert("Enter a valid item name and due date.");

    return;

  }

  state.deadlines.push({

    ...data,

    name: data.name.trim(),

    done: false

  });

  event.target.reset();

  save();

  render();

};

/* ADD VENDOR INVOICE */

$("invoiceForm").onsubmit = event => {

  event.preventDefault();

  const data = Object.fromEntries(

    new FormData(event.target)

  );

  const amount = Number(data.amount);

  if (

    !data.vendor.trim() ||

    !data.number.trim() ||

    !validDate(data.date) ||

    !validAmount(amount) ||

    amount <= 0

  ) {

    alert("Enter valid invoice information.");

    return;

  }

  const duplicate = state.invoices.some(invoice =>

    normalize(invoice.vendor) ===

      normalize(data.vendor) &&

    normalize(invoice.number) ===

      normalize(data.number)

  );

  if (duplicate && !confirm(

    "A matching vendor and invoice number already exists. " +

    "Are you sure you want to add this invoice?"

  )) {

    return;

  }

  state.invoices.push({

    ...data,

    vendor: data.vendor.trim(),

    number: data.number.trim(),

    amount: Math.round(amount * 100) / 100,

    paid: false

  });

  event.target.reset();

  save();

  render();

};

/* LOAD FICTIONAL SAMPLE BUSINESS */

$("demo").onclick = () => {

  if (!confirm(

    "Replace current information with fictional sample data?"

  )) {

    return;

  }

  state = {

    business: "Sample Cafe",

    horizon: 14,

    finance: {

      bank: 18450,

      payroll: 5800,

      tax: 2200,

      rent: 3500,

      other: 0,

      reserve: 1500

    },

    deadlines: [

      {

        name: "Business Insurance",

        category: "Insurance",

        date: futureDate(12),

        done: false

      },

      {

        name: "Equipment Inspection",

        category: "Maintenance",

        date: futureDate(-2),

        done: false

      },

      {

        name: "Business License Renewal",

        category: "Business License",

        date: futureDate(45),

        done: false

      }

    ],

    invoices: [

      {

        vendor: "Sample Food Supplier",

        number: "INV-101",

        amount: 2600,

        date: futureDate(5),

        paid: false

      },

      {

        vendor: "Sample Packaging Company",

        number: "INV-205",

        amount: 450,

        date: futureDate(25),

        paid: false

      },

      {

        vendor: "Sample Cleaning Services",

        number: "INV-310",

        amount: 175,

        date: futureDate(-10),

        paid: true

      }

    ]

  };

  save();

  sync();

  $("message").textContent =

    "Fictional sample business data loaded.";

};

/* PRINT BUSINESS REPORT */

$("print").onclick = () => {

  window.print();

};

/* RESET APPLICATION */

$("reset").onclick = () => {

  if (confirm(

    "Clear all business information? " +

    "Export a backup first if needed."

  )) {

    state = freshState();

    $("deadlineForm").reset();

    $("invoiceForm").reset();

    save();

    sync();

    $("message").textContent =

      "All business information has been cleared.";

  }

};

/* EXPORT BUSINESS DATA */

$("export").onclick = () => {

  const file = new Blob(

    [JSON.stringify(state, null, 2)],

    { type: "application/json" }

  );

  const url = URL.createObjectURL(file);

  const link = document.createElement("a");

  link.href = url;

  link.download =

    "business-blindspot-backup-" +

    futureDate(0) +

    ".json";

  document.body.append(link);

  link.click();

  link.remove();

  setTimeout(

    () => URL.revokeObjectURL(url),

    1000

  );

};

/* IMPORT BUSINESS DATA */

$("import").onchange = async event => {

  try {

    const file = event.target.files[0];

    if (!file) {

      return;

    }

    const imported = JSON.parse(

      await file.text()

    );

    if (!validState(imported)) {

      throw new Error("Invalid backup file");

    }

    if (confirm(

      "Replace current information with this backup?"

    )) {

      state = imported;

      save();

      sync();

      $("message").textContent =

        "Business data successfully imported.";

    }

  } catch (error) {

    $("message").textContent =

      "Import failed. Select a valid Business Blindspot backup.";

  } finally {

    event.target.value = "";

  }

};

/* REFRESH DATE-BASED WARNINGS */

window.addEventListener("focus", render);

setInterval(render, 60000);

/* INITIALIZE APPLICATION */

sync();
