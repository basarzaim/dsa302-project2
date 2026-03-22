const REGION_ORDER = [
  "asia",
  "europe",
  "africa",
  "north_america",
  "south_america",
  "oceania",
];

const REGION_LABELS = {
  asia: "Asia",
  europe: "Europe",
  africa: "Africa",
  north_america: "North America",
  south_america: "South America",
  oceania: "Oceania",
};

const REGION_COLORS = {
  asia: "#2563eb",
  europe: "#0f766e",
  africa: "#d97706",
  north_america: "#7c3aed",
  south_america: "#db2777",
  oceania: "#0891b2",
};

const V1_COLORS = ["#60a5fa", "#f97316", "#facc15", "#22c55e", "#a855f7", "#f43f5e"];
const V2_HIGHLIGHT = "#2563eb";
const V2_NEUTRAL = "#cbd5e1";

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(",").map((header) => header.trim());
  const rows = lines.slice(1).map((line) => {
    const values = line.split(",");
    const row = {};
    headers.forEach((header, index) => {
      const raw = (values[index] ?? "").trim();
      if (header === "year") {
        row.year = Number.parseInt(raw, 10);
      } else {
        row[header] = raw === "" ? 0 : Number.parseInt(raw.replace(/\s+/g, ""), 10) || 0;
      }
    });
    return row;
  });
  return { headers, rows };
}

function deriveRegionCountries(headers) {
  const groups = {};
  REGION_ORDER.forEach((region, index) => {
    const start = headers.indexOf(region) + 1;
    const end =
      index < REGION_ORDER.length - 1
        ? headers.indexOf(REGION_ORDER[index + 1])
        : headers.indexOf("stateless");
    groups[region] = headers.slice(start, end);
  });
  return groups;
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

function formatPercent(value) {
  return `${value.toFixed(1)}%`;
}

function titleCase(key) {
  return key
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getCountryCandidates(regionGroups, regionFocus) {
  if (regionFocus === "all") {
    return REGION_ORDER.flatMap((region) => regionGroups[region]);
  }
  return regionGroups[regionFocus];
}

function getTopCountries(row, regionGroups, regionFocus, limit) {
  return getCountryCandidates(regionGroups, regionFocus)
    .map((key) => ({ key, label: titleCase(key), value: row[key] || 0 }))
    .filter((entry) => entry.value > 0)
    .sort((left, right) => right.value - left.value)
    .slice(0, limit);
}

function getRegionLeader(row) {
  return REGION_ORDER.map((region) => ({
    region,
    value: row[region] || 0,
  })).sort((left, right) => right.value - left.value)[0];
}

function getCagr(start, end, periods) {
  if (!start || !end || periods <= 0) {
    return 0;
  }
  return (Math.pow(end / start, 1 / periods) - 1) * 100;
}

function buildSummary(rows, regionGroups) {
  const first = rows[0];
  const last = rows[rows.length - 1];
  const regionLeader = getRegionLeader(last);
  const topCountry = getTopCountries(last, regionGroups, "all", 1)[0];
  const cagr = getCagr(first.total, last.total, last.year - first.year);
  const rebound =
    ((last.total - rows[rows.length - 6].total) / rows[rows.length - 6].total) * 100;

  return [
    {
      label: "Latest Total",
      value: formatNumber(last.total),
      note: `Inbound immigration in ${last.year}.`,
    },
    {
      label: "Long-run Growth",
      value: formatPercent(cagr),
      note: `Compound annual growth from ${first.year} to ${last.year}.`,
    },
    {
      label: "Leading Region",
      value: REGION_LABELS[regionLeader.region],
      note: `${formatPercent((regionLeader.value / last.total) * 100)} of all arrivals in ${last.year}.`,
    },
    {
      label: "Top Nationality",
      value: topCountry.label,
      note: `${formatNumber(topCountry.value)} arrivals in ${last.year}; ${formatPercent(rebound)} higher than five years earlier.`,
    },
  ];
}

function updateMetricCards(summary) {
  const container = document.getElementById("metrics");
  container.innerHTML = summary
    .map(
      (item) => `
        <article class="metric-card">
          <div class="metric-label">${item.label}</div>
          <div class="metric-value">${item.value}</div>
          <div class="metric-note">${item.note}</div>
        </article>
      `,
    )
    .join("");
}

function buildV1TotalChart(rows) {
  const traces = [
    {
      x: rows.map((row) => row.year),
      y: rows.map((row) => row.total),
      type: "scatter",
      mode: "lines",
      name: "Total",
      line: { color: "#f8fafc", width: 4 },
    },
  ];

  REGION_ORDER.forEach((region, index) => {
    traces.push({
      x: rows.map((row) => row.year),
      y: rows.map((row) => row[region]),
      type: "scatter",
      mode: "lines",
      name: REGION_LABELS[region],
      line: { color: V1_COLORS[index], width: 2.5 },
      opacity: 0.95,
    });
  });

  Plotly.newPlot("trendChart", traces, {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(15,23,42,0.25)",
    font: { color: "#e2e8f0" },
    margin: { l: 60, r: 20, t: 10, b: 45 },
    xaxis: { gridcolor: "rgba(148,163,184,0.18)" },
    yaxis: { gridcolor: "rgba(148,163,184,0.18)", tickformat: "," },
    legend: { orientation: "h", y: -0.25 },
  }, { displayModeBar: false, responsive: true });
}

function buildV1CompositionChart(rows) {
  const traces = REGION_ORDER.map((region, index) => ({
    x: rows.map((row) => row.year),
    y: rows.map((row) => ((row[region] || 0) / row.total) * 100),
    type: "bar",
    name: REGION_LABELS[region],
    marker: { color: V1_COLORS[index] },
  }));

  Plotly.newPlot("compositionChart", traces, {
    barmode: "stack",
    barnorm: "percent",
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(15,23,42,0.25)",
    font: { color: "#e2e8f0" },
    margin: { l: 60, r: 20, t: 10, b: 45 },
    xaxis: { gridcolor: "rgba(148,163,184,0.12)" },
    yaxis: { title: "Regional share", ticksuffix: "%", gridcolor: "rgba(148,163,184,0.18)" },
    legend: { orientation: "h", y: -0.25 },
  }, { displayModeBar: false, responsive: true });
}

function buildV1CountryChart(row, regionGroups, regionFocus) {
  const countries = getTopCountries(row, regionGroups, regionFocus, 15);
  Plotly.newPlot("countryChart", [
    {
      x: countries.map((country) => country.label),
      y: countries.map((country) => country.value),
      type: "bar",
      marker: { color: countries.map((_, index) => V1_COLORS[index % V1_COLORS.length]) },
    },
  ], {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(15,23,42,0.25)",
    font: { color: "#e2e8f0" },
    margin: { l: 55, r: 20, t: 10, b: 110 },
    xaxis: { tickangle: -35 },
    yaxis: { tickformat: ",", gridcolor: "rgba(148,163,184,0.18)" },
  }, { displayModeBar: false, responsive: true });
}

function buildV1Heatmap(rows, regionGroups, regionFocus) {
  const focusCountries = getTopCountries(rows[rows.length - 1], regionGroups, regionFocus, 10);
  const z = focusCountries.map((country) => rows.map((row) => row[country.key]));

  Plotly.newPlot("focusChart", [
    {
      x: rows.map((row) => row.year),
      y: focusCountries.map((country) => country.label),
      z,
      type: "heatmap",
      colorscale: "YlGnBu",
    },
  ], {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(15,23,42,0.25)",
    font: { color: "#e2e8f0" },
    margin: { l: 130, r: 20, t: 10, b: 45 },
  }, { displayModeBar: false, responsive: true });
}

function buildV2TrendChart(rows) {
  const years = rows.map((row) => row.year);
  const totals = rows.map((row) => row.total);
  const peak = rows.reduce((best, current) => (current.total > best.total ? current : best), rows[0]);

  Plotly.newPlot("trendChart", [
    {
      x: years,
      y: totals,
      type: "scatter",
      mode: "lines",
      fill: "tozeroy",
      fillcolor: "rgba(37,99,235,0.12)",
      line: { color: V2_HIGHLIGHT, width: 4, shape: "spline", smoothing: 0.35 },
      hovertemplate: "%{x}: %{y:,}<extra></extra>",
    },
  ], {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: "#0f172a" },
    margin: { l: 68, r: 18, t: 14, b: 48 },
    xaxis: { gridcolor: "rgba(148,163,184,0.18)", zeroline: false },
    yaxis: { tickformat: ",", gridcolor: "rgba(148,163,184,0.18)", zeroline: false },
    annotations: [
      {
        x: peak.year,
        y: peak.total,
        text: `Peak year: ${peak.year}`,
        showarrow: true,
        arrowcolor: V2_HIGHLIGHT,
        bgcolor: "rgba(255,255,255,0.9)",
        bordercolor: "rgba(37,99,235,0.25)",
      },
    ],
  }, { displayModeBar: false, responsive: true });
}

function buildV2CompositionChart(rows) {
  const traces = REGION_ORDER.map((region) => ({
    x: rows.map((row) => row.year),
    y: rows.map((row) => ((row[region] || 0) / row.total) * 100),
    stackgroup: "one",
    groupnorm: "percent",
    mode: "lines",
    name: REGION_LABELS[region],
    line: { color: REGION_COLORS[region], width: 1.5 },
    fillcolor: REGION_COLORS[region],
    hovertemplate: `${REGION_LABELS[region]}<br>%{x}: %{y:.1f}%<extra></extra>`,
  }));

  Plotly.newPlot("compositionChart", traces, {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: "#0f172a" },
    margin: { l: 64, r: 18, t: 14, b: 48 },
    xaxis: { gridcolor: "rgba(148,163,184,0.12)", zeroline: false },
    yaxis: { ticksuffix: "%", gridcolor: "rgba(148,163,184,0.18)", zeroline: false },
    legend: { orientation: "h", y: -0.22 },
  }, { displayModeBar: false, responsive: true });
}

function buildV2CountryChart(row, regionGroups, regionFocus) {
  const countries = getTopCountries(row, regionGroups, regionFocus, 10).reverse();
  Plotly.newPlot("countryChart", [
    {
      x: countries.map((country) => country.value),
      y: countries.map((country) => country.label),
      type: "bar",
      orientation: "h",
      marker: {
        color: countries.map((_, index) => `rgba(37,99,235,${0.35 + index * 0.05})`),
        line: { color: V2_HIGHLIGHT, width: 1 },
      },
      hovertemplate: "%{y}: %{x:,}<extra></extra>",
    },
  ], {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: "#0f172a" },
    margin: { l: 150, r: 18, t: 14, b: 48 },
    xaxis: { tickformat: ",", gridcolor: "rgba(148,163,184,0.18)", zeroline: false },
    yaxis: { automargin: true },
  }, { displayModeBar: false, responsive: true });
}

function buildV2FocusChart(rows, regionGroups, regionFocus, year) {
  const selectedRow = rows.find((row) => row.year === year) || rows[rows.length - 1];
  const focusCountries = getTopCountries(selectedRow, regionGroups, regionFocus, 5);
  const traces = focusCountries.map((country, index) => ({
    x: rows.map((row) => row.year),
    y: rows.map((row) => row[country.key]),
    type: "scatter",
    mode: "lines",
    name: country.label,
    line: {
      color: index === 0 ? V2_HIGHLIGHT : Object.values(REGION_COLORS)[index % REGION_ORDER.length],
      width: index === 0 ? 4 : 2.4,
      shape: "spline",
      smoothing: 0.2,
    },
    opacity: index === 0 ? 1 : 0.75,
    hovertemplate: `${country.label}<br>%{x}: %{y:,}<extra></extra>`,
  }));

  Plotly.newPlot("focusChart", traces, {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: "#0f172a" },
    margin: { l: 68, r: 18, t: 14, b: 48 },
    xaxis: { gridcolor: "rgba(148,163,184,0.12)", zeroline: false },
    yaxis: { tickformat: ",", gridcolor: "rgba(148,163,184,0.18)", zeroline: false },
    legend: { orientation: "h", y: -0.25 },
  }, { displayModeBar: false, responsive: true });
}

function updateInsightList(rows, regionGroups, regionFocus, year) {
  const selectedRow = rows.find((row) => row.year === year) || rows[rows.length - 1];
  const latestRow = rows[rows.length - 1];
  const topCountries = getTopCountries(selectedRow, regionGroups, regionFocus, 3);
  const leadingRegion = getRegionLeader(selectedRow);
  const priorRow = rows[Math.max(0, rows.findIndex((row) => row.year === year) - 10)] || rows[0];
  const totalDelta = (((selectedRow.total - priorRow.total) / priorRow.total) * 100).toFixed(1);

  const lines = [
    `${selectedRow.year} is led by ${REGION_LABELS[leadingRegion.region]}, contributing ${formatPercent((leadingRegion.value / selectedRow.total) * 100)} of all arrivals.`,
    `${topCountries.map((country) => country.label).join(", ")} are the strongest individual nationalities in the selected view.`,
    `Compared with ${priorRow.year}, the total volume is ${totalDelta}% ${selectedRow.total >= priorRow.total ? "higher" : "lower"}.`,
    `By ${latestRow.year}, the dataset reaches ${formatNumber(latestRow.total)} total arrivals, showing the long-run upward trend clearly.`,
  ];

  document.getElementById("insights").innerHTML = lines.map((line) => `<li>${line}</li>`).join("");
}

function boot() {
  fetch("../japan_immigration_statistics_inbound.csv")
    .then((response) => response.text())
    .then((text) => {
      const { headers, rows } = parseCsv(text);
      const regionGroups = deriveRegionCountries(headers);
      const version = document.body.dataset.version;
      const summary = buildSummary(rows, regionGroups);
      const yearInput = document.getElementById("yearRange");
      const yearLabel = document.getElementById("yearValue");
      const regionSelect = document.getElementById("regionSelect");

      REGION_ORDER.forEach((region) => {
        const option = document.createElement("option");
        option.value = region;
        option.textContent = REGION_LABELS[region];
        regionSelect.appendChild(option);
      });

      yearInput.min = rows[0].year;
      yearInput.max = rows[rows.length - 1].year;
      yearInput.value = rows[rows.length - 1].year;

      updateMetricCards(summary);

      function render() {
        const selectedYear = Number.parseInt(yearInput.value, 10);
        const regionFocus = regionSelect.value;
        yearLabel.textContent = selectedYear;

        if (version === "v1") {
          buildV1TotalChart(rows);
          buildV1CompositionChart(rows);
          buildV1CountryChart(
            rows.find((row) => row.year === selectedYear) || rows[rows.length - 1],
            regionGroups,
            regionFocus,
          );
          buildV1Heatmap(rows, regionGroups, regionFocus);
          updateInsightList(rows, regionGroups, regionFocus, selectedYear);
        } else {
          buildV2TrendChart(rows);
          buildV2CompositionChart(rows);
          buildV2CountryChart(
            rows.find((row) => row.year === selectedYear) || rows[rows.length - 1],
            regionGroups,
            regionFocus,
          );
          buildV2FocusChart(rows, regionGroups, regionFocus, selectedYear);
          updateInsightList(rows, regionGroups, regionFocus, selectedYear);
        }
      }

      yearInput.addEventListener("input", render);
      regionSelect.addEventListener("change", render);
      render();
    })
    .catch((error) => {
      document.body.innerHTML = `<pre style="padding:24px;font-family:Arial,sans-serif;">Failed to load dashboard data.\n${error}</pre>`;
    });
}

boot();
