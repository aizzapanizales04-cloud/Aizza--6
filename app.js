
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getDatabase,
  ref,
  onValue,
  set
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// =====================================================
// AIZZA FIREBASE CONFIGURATION
// =====================================================

const firebaseConfig = {
  apiKey: "AIzaSyCmdlAD8VWAhfQH_sS7ACSviLWF3M8IGak",
  authDomain: "aizza-3d822.firebaseapp.com",
  databaseURL: "https://aizza-3d822-default-rtdb.firebaseio.com",
  projectId: "aizza-3d822",
  storageBucket: "aizza-3d822.firebasestorage.app",
  messagingSenderId: "715346081633",
  appId: "1:715346081633:web:fe86bcb069f53868ffb720",
  measurementId: "G-YPZRFYY9YY"
};

// =====================================================
// INITIALIZE FIREBASE
// =====================================================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const $ = id => document.getElementById(id);

// =====================================================
// GLOBAL VARIABLES
// =====================================================

let allSensorData = {};
let selectedDate = "";
let chart = null;
let isAuthenticated = false;
let listenersStarted = false;

// =====================================================
// FIREBASE STATUS
// =====================================================

function status(text, online) {
  const statusText = $("firebaseStatus");
  const statusDot = $("firebaseStatusDot");

  if (statusText) statusText.textContent = text;

  if (statusDot) {
    statusDot.classList.toggle("online", online);
  }
}

// =====================================================
// NUMBER HELPERS
// =====================================================

function num(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function fmt(value) {
  return value == null ? "--" : Number(value).toFixed(1);
}

// =====================================================
// GET AVAILABLE DATES
// =====================================================

function dates() {
  return Object.keys(allSensorData || {})
    .filter(date =>
      allSensorData[date] &&
      typeof allSensorData[date] === "object"
    )
    .sort()
    .reverse();
}

// =====================================================
// GET SENSOR READINGS
// =====================================================

function readings(date) {
  const day = allSensorData[date];

  if (!day || typeof day !== "object") {
    return [];
  }

  return Object.keys(day)
    .sort()
    .flatMap(time => {
      const record = day[time];

      if (!record || typeof record !== "object") {
        return [];
      }

      const temperature = num(record.temperature);
      const humidity = num(record.humidity);

      if (temperature === null && humidity === null) {
        return [];
      }

      return [{
        time,
        temperature,
        humidity
      }];
    });
}

// =====================================================
// GET LATEST SENSOR READING
// =====================================================

function latest() {
  let result = null;

  Object.keys(allSensorData || {})
    .sort()
    .forEach(date => {

      Object.keys(allSensorData[date] || {})
        .sort()
        .forEach(time => {

          const record = allSensorData[date][time];

          if (!record || typeof record !== "object") {
            return;
          }

          const temperature = num(record.temperature);
          const humidity = num(record.humidity);

          if (temperature !== null || humidity !== null) {
            result = {
              date,
              time,
              temperature,
              humidity
            };
          }
        });
    });

  return result;
}

// =====================================================
// POPULATE DATE SELECTORS
// =====================================================

function fillDates() {
  const list = dates();

  [
    $("graphDate"),
    $("historyDate")
  ].forEach(select => {

    if (!select) return;

    const old = select.value;

    select.innerHTML = "";

    if (!list.length) {

      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No dates available";

      select.appendChild(option);

    } else {

      list.forEach(date => {

        const option = document.createElement("option");

        option.value = date;
        option.textContent = date;

        select.appendChild(option);

      });

      select.value = list.includes(old)
        ? old
        : (list.includes(selectedDate) ? selectedDate : list[0]);
    }
  });
}

// =====================================================
// UPDATE CURRENT SENSOR VALUES
// =====================================================

function updateCurrent() {
  const record = latest();

  $("currentTemperature").textContent =
    record ? `${fmt(record.temperature)} °C` : "-- °C";

  $("currentHumidity").textContent =
    record ? `${fmt(record.humidity)} %` : "-- %";

  if (record) {
    console.log("[AIZZA LATEST]", record);
  }
}

// =====================================================
// UPDATE SENSOR GRAPH
// =====================================================

function updateChart() {

  if (typeof Chart === "undefined") {
    console.error("[AIZZA GRAPH] Chart.js missing.");
    return;
  }

  const rows = readings($("graphDate").value);

  if (chart) {
    chart.destroy();
  }

  chart = new Chart($("sensorChart"), {

    type: "line",

    data: {

      labels: rows.map(record => record.time),

      datasets: [

        {
          label: "Temperature (°C)",
          data: rows.map(record => record.temperature),

          borderColor: "#111",
          backgroundColor: "rgba(17,17,17,.06)",
          pointBackgroundColor: "#111",

          yAxisID: "temperature",
          tension: 0.3,
          borderWidth: 2,
          pointRadius: 3
        },

        {
          label: "Humidity (%)",
          data: rows.map(record => record.humidity),

          borderColor: "#777",
          backgroundColor: "rgba(119,119,119,.06)",
          pointBackgroundColor: "#777",

          yAxisID: "humidity",
          tension: 0.3,
          borderWidth: 2,
          pointRadius: 3
        }

      ]
    },

    options: {

      responsive: true,
      maintainAspectRatio: false,

      interaction: {
        mode: "index",
        intersect: false
      },

      plugins: {
        legend: {
          labels: {
            usePointStyle: true,
            color: "#555"
          }
        }
      },

      scales: {

        x: {
          ticks: {
            color: "#888"
          },
          grid: {
            color: "#f0f0f0"
          }
        },

        temperature: {
          type: "linear",
          position: "left",

          title: {
            display: true,
            text: "Temperature (°C)"
          },

          ticks: {
            color: "#555"
          },

          grid: {
            color: "#eee"
          }
        },

        humidity: {
          type: "linear",
          position: "right",

          title: {
            display: true,
            text: "Humidity (%)"
          },

          ticks: {
            color: "#777"
          },

          grid: {
            drawOnChartArea: false
          }
        }

      }
    }
  });
}

// =====================================================
// UPDATE SENSOR HISTORY
// =====================================================

function updateHistory() {

  const body = $("historyTableBody");
  const rows = readings($("historyDate").value);

  body.innerHTML = "";

  if (!rows.length) {

    body.innerHTML =
      '<tr><td colspan="3" class="empty">No sensor data available.</td></tr>';

  } else {

    rows.slice().reverse().forEach(record => {

      const tr = document.createElement("tr");

      [
        `${record.time}`,
        `${fmt(record.temperature)} °C`,
        `${fmt(record.humidity)} %`
      ].forEach(value => {

        const td = document.createElement("td");
        td.textContent = value;

        tr.appendChild(td);

      });

      body.appendChild(tr);

    });
  }

  $("recordCount").textContent =
    `${rows.length} ${rows.length === 1 ? "record" : "records"}`;
}

// =====================================================
// UPDATE DASHBOARD
// =====================================================

function updateDashboard() {

  const list = dates();

  if (!list.length) {

    $("currentTemperature").textContent = "-- °C";
    $("currentHumidity").textContent = "-- %";

    $("historyTableBody").innerHTML =
      '<tr><td colspan="3" class="empty">Waiting for sensor records...</td></tr>';

    $("recordCount").textContent = "0 records";

    fillDates();
    updateChart();

    return;
  }

  if (!selectedDate || !list.includes(selectedDate)) {
    selectedDate = list[0];
  }

  fillDates();

  updateCurrent();
  updateChart();
  updateHistory();
}

// =====================================================
// GRAPH DATE SELECTOR
// =====================================================

$("graphDate").addEventListener("change", () => {

  selectedDate = $("graphDate").value;

  $("historyDate").value = selectedDate;

  updateChart();
  updateHistory();

});

// =====================================================
// HISTORY DATE SELECTOR
// =====================================================

$("historyDate").addEventListener("change", () => {

  selectedDate = $("historyDate").value;

  $("graphDate").value = selectedDate;

  updateHistory();
  updateChart();

});

// =====================================================
// SHOW / HIDE HISTORY
// =====================================================

$("toggleHistory").addEventListener("click", () => {

  const hidden =
    $("historyContent").classList.toggle("hidden");

  $("toggleHistory").textContent =
    hidden ? "SHOW HISTORY" : "HIDE HISTORY";

  if (!hidden) {
    updateHistory();
  }

});

// =====================================================
// RELAY CONTROL
// =====================================================

async function relayCommand(node, value) {

  if (!isAuthenticated) {

    $("message").textContent =
      "Waiting for Firebase authentication.";

    return;
  }

  try {

    await set(
      ref(db, `Relay_Control/${node}`),
      value
    );

    $("message").textContent =
      `${node} command sent: ${value ? "ON" : "OFF"}.`;

    console.log(`[AIZZA ${node}] Command`, value);

  } catch (error) {

    console.error("[AIZZA RELAY] Write failed", error);

    $("message").textContent =
      "Relay command failed.";

  }
}

// =====================================================
// RELAY BUTTONS
// =====================================================

$("relay1On").addEventListener("click", () => {
  relayCommand("LED1", true);
});

$("relay1Off").addEventListener("click", () => {
  relayCommand("LED1", false);
});

$("relay2On").addEventListener("click", () => {
  relayCommand("LED2", true);
});

$("relay2Off").addEventListener("click", () => {
  relayCommand("LED2", false);
});

// =====================================================
// DISPLAY RELAY STATUS
// =====================================================

function showRelay(number, on) {

  const element = $(`relay${number}Status`);

  if (!element) return;

  element.textContent = on ? "ON" : "OFF";

  element.classList.toggle("is-on", on);
  element.classList.toggle("is-off", !on);

}

// =====================================================
// FIREBASE DATABASE LISTENERS
// =====================================================

function startListeners() {

  if (listenersStarted) return;

  listenersStarted = true;

  // SENSOR DATA

  onValue(
    ref(db, "ESP32_Data"),

    snapshot => {

      allSensorData = snapshot.val() || {};

      status("FIREBASE ONLINE", true);

      $("message").textContent =
        "Firebase data synchronized.";

      updateDashboard();

      console.log(
        "[AIZZA FIREBASE] Data received",
        allSensorData
      );

    },

    error => {

      console.error(
        "[AIZZA FIREBASE] Read error",
        error
      );

      status("FIREBASE ERROR", false);

    }
  );

  // RELAY 1 STATUS

  onValue(
    ref(db, "Relay_Status/LED1"),

    snapshot => {
      showRelay(1, snapshot.val() === true);
    }
  );

  // RELAY 2 STATUS

  onValue(
    ref(db, "Relay_Status/LED2"),

    snapshot => {
      showRelay(2, snapshot.val() === true);
    }
  );

}

// =====================================================
// AIZZA CONSOLE
// =====================================================

console.log("=================================");
console.log("AIZZA ENVIRONMENT MONITOR");
console.log("Database path: /ESP32_Data");
console.log("Relay paths: /Relay_Control and /Relay_Status");
console.log("=================================");

status("CONNECTING", false);

// =====================================================
// FIREBASE AUTHENTICATION
// =====================================================

signInAnonymously(auth).catch(error => {

  console.error("[AIZZA AUTH]", error);

  status("AUTH ERROR", false);

});

onAuthStateChanged(auth, user => {

  isAuthenticated = !!user;

  if (user) {

    console.log(
      "[AIZZA AUTH] Anonymous dashboard sign-in successful."
    );

    startListeners();

  } else {

    status("NOT AUTHENTICATED", false);

  }

});
