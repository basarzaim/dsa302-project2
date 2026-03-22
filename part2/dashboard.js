const parseDate = d3.timeParse("%Y-%m-%d");
const formatDate = d3.timeFormat("%b %d");

const colors = {
  recovery: "#2563eb",
  lowZone: "#fee2e2",
  midZone: "#fef3c7",
  highZone: "#dcfce7",
  light: "#bfdbfe",
  rem: "#60a5fa",
  deep: "#1d4ed8",
  activity: "#0f766e",
  activitySoft: "#99f6e4",
  text: "#0f172a",
  muted: "#475569",
  grid: "#e2e8f0",
};

const chosenUsers = [
  "USER_00110",
  "USER_00092",
  "USER_00197",
  "USER_00054",
  "USER_00055",
];

function avg(values) {
  return values.length ? d3.mean(values) : 0;
}

function latest(array) {
  return array[array.length - 1];
}

function fmt(value, digits = 1) {
  return d3.format(`,.${digits}f`)(value);
}

function recoveryLabel(score) {
  if (score < 34) return "Low";
  if (score < 67) return "Moderate";
  return "High";
}

function profileText(rows) {
  const row = latest(rows);
  return `${row.user_id} · ${row.gender}, ${row.age} years · ${row.fitness_level} · ${row.primary_sport}`;
}

function buildSummary(rows) {
  const latestRow = latest(rows);
  const recent7 = rows.slice(-7);
  return [
    {
      label: "Recovery",
      value: `${fmt(latestRow.recovery_score)}%`,
      note: `${recoveryLabel(latestRow.recovery_score)} readiness on ${formatDate(latestRow.date)}`,
      bg: "#eff6ff",
    },
    {
      label: "Sleep",
      value: `${fmt(avg(recent7.map((row) => row.sleep_hours)), 1)}h`,
      note: "Average sleep across the last 7 nights",
      bg: "#f8fafc",
    },
    {
      label: "HRV",
      value: fmt(latestRow.hrv, 0),
      note: `Latest resting HRV, baseline ${fmt(latestRow.hrv_baseline, 0)}`,
      bg: "#ecfeff",
    },
    {
      label: "Resting HR",
      value: fmt(latestRow.resting_heart_rate, 1),
      note: `Latest resting HR, baseline ${fmt(latestRow.rhr_baseline, 0)}`,
      bg: "#fff7ed",
    },
  ];
}

function renderSummary(rows) {
  const container = document.getElementById("summaryGrid");
  container.innerHTML = buildSummary(rows)
    .map(
      (item) => `
        <div class="summary-card" style="background:${item.bg}">
          <div class="metric-label">${item.label}</div>
          <div class="value">${item.value}</div>
          <div class="note">${item.note}</div>
        </div>
      `,
    )
    .join("");
}

function clearChart(target) {
  d3.select(target).selectAll("*").remove();
}

function renderRecoveryTrend(rows) {
  clearChart("#recoveryTrend");
  const data = rows.slice(-21);
  const width = 326;
  const height = 210;
  const margin = { top: 12, right: 16, bottom: 32, left: 38 };

  const svg = d3
    .select("#recoveryTrend")
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`);

  const x = d3
    .scalePoint()
    .domain(data.map((row) => row.date))
    .range([margin.left, width - margin.right]);

  const y = d3.scaleLinear().domain([0, 100]).range([height - margin.bottom, margin.top]);

  const zones = [
    { y0: 0, y1: 33, color: colors.lowZone },
    { y0: 33, y1: 66, color: colors.midZone },
    { y0: 66, y1: 100, color: colors.highZone },
  ];

  svg
    .append("g")
    .selectAll("rect")
    .data(zones)
    .join("rect")
    .attr("x", margin.left)
    .attr("width", width - margin.left - margin.right)
    .attr("y", (d) => y(d.y1))
    .attr("height", (d) => y(d.y0) - y(d.y1))
    .attr("fill", (d) => d.color);

  svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(
      d3
        .axisBottom(x)
        .tickValues(data.filter((_, index) => index % 5 === 0).map((row) => row.date))
        .tickFormat((date) => formatDate(date)),
    )
    .call((g) => g.selectAll("text").attr("fill", colors.muted).attr("font-size", 10))
    .call((g) => g.selectAll("line").attr("stroke", colors.grid))
    .call((g) => g.select(".domain").attr("stroke", colors.grid));

  svg
    .append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).tickValues([0, 33, 66, 100]))
    .call((g) => g.selectAll("text").attr("fill", colors.muted).attr("font-size", 10))
    .call((g) => g.selectAll("line").attr("stroke", colors.grid))
    .call((g) => g.select(".domain").attr("stroke", colors.grid));

  const line = d3
    .line()
    .x((d) => x(d.date))
    .y((d) => y(d.recovery_score))
    .curve(d3.curveMonotoneX);

  svg
    .append("path")
    .datum(data)
    .attr("fill", "none")
    .attr("stroke", colors.recovery)
    .attr("stroke-width", 3.5)
    .attr("stroke-linecap", "round")
    .attr("d", line);

  svg
    .append("g")
    .selectAll("circle")
    .data(data)
    .join("circle")
    .attr("cx", (d) => x(d.date))
    .attr("cy", (d) => y(d.recovery_score))
    .attr("r", 3.2)
    .attr("fill", "#ffffff")
    .attr("stroke", colors.recovery)
    .attr("stroke-width", 2);
}

function renderSleepStages(rows) {
  clearChart("#sleepStages");
  const data = rows.slice(-7);
  const width = 326;
  const height = 216;
  const margin = { top: 12, right: 16, bottom: 32, left: 40 };
  const svg = d3
    .select("#sleepStages")
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`);

  const series = d3.stack().keys(["light_sleep_hours", "rem_sleep_hours", "deep_sleep_hours"])(data);
  const x = d3
    .scaleBand()
    .domain(data.map((row) => row.date))
    .range([margin.left, width - margin.right])
    .padding(0.24);
  const y = d3.scaleLinear().domain([0, 9]).range([height - margin.bottom, margin.top]);

  svg
    .append("g")
    .call((g) =>
      g
        .selectAll("line")
        .data(y.ticks(4))
        .join("line")
        .attr("x1", margin.left)
        .attr("x2", width - margin.right)
        .attr("y1", (d) => y(d))
        .attr("y2", (d) => y(d))
        .attr("stroke", colors.grid),
    );

  const fillMap = {
    light_sleep_hours: colors.light,
    rem_sleep_hours: colors.rem,
    deep_sleep_hours: colors.deep,
  };

  svg
    .append("g")
    .selectAll("g")
    .data(series)
    .join("g")
    .attr("fill", (d) => fillMap[d.key])
    .selectAll("rect")
    .data((d) => d)
    .join("rect")
    .attr("x", (d) => x(d.data.date))
    .attr("y", (d) => y(d[1]))
    .attr("height", (d) => y(d[0]) - y(d[1]))
    .attr("width", x.bandwidth())
    .attr("rx", 8);

  svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).tickFormat((date) => formatDate(date)))
    .call((g) => g.selectAll("text").attr("fill", colors.muted).attr("font-size", 10))
    .call((g) => g.selectAll("line").attr("stroke", colors.grid))
    .call((g) => g.select(".domain").attr("stroke", colors.grid));

  svg
    .append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).tickValues([0, 3, 6, 9]))
    .call((g) => g.selectAll("text").attr("fill", colors.muted).attr("font-size", 10))
    .call((g) => g.selectAll("line").attr("stroke", colors.grid))
    .call((g) => g.select(".domain").attr("stroke", colors.grid));

  const legend = [
    ["Light", colors.light],
    ["REM", colors.rem],
    ["Deep", colors.deep],
  ];

  const legendGroup = svg.append("g").attr("transform", `translate(${margin.left},${height - 8})`);
  legend.forEach(([label, color], index) => {
    const offset = index * 80;
    legendGroup.append("circle").attr("cx", offset).attr("cy", 0).attr("r", 4).attr("fill", color);
    legendGroup
      .append("text")
      .attr("x", offset + 10)
      .attr("y", 4)
      .attr("fill", colors.muted)
      .attr("font-size", 10)
      .text(label);
  });
}

function renderActivityMix(rows) {
  clearChart("#activityMix");
  const recent30 = rows.slice(-30).filter((row) => row.activity_type !== "Rest Day");
  const grouped = d3
    .rollups(
      recent30,
      (values) => values.length,
      (row) => row.activity_type,
    )
    .sort((a, b) => d3.descending(a[1], b[1]))
    .slice(0, 5)
    .map(([activity, count]) => ({ activity, count }));

  const width = 326;
  const height = 210;
  const margin = { top: 12, right: 16, bottom: 16, left: 94 };
  const svg = d3
    .select("#activityMix")
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`);

  const x = d3
    .scaleLinear()
    .domain([0, d3.max(grouped, (d) => d.count) || 1])
    .nice()
    .range([margin.left, width - margin.right]);

  const y = d3
    .scaleBand()
    .domain(grouped.map((d) => d.activity))
    .range([margin.top, height - margin.bottom])
    .padding(0.24);

  svg
    .append("g")
    .call((g) =>
      g
        .selectAll("line")
        .data(x.ticks(4))
        .join("line")
        .attr("x1", (d) => x(d))
        .attr("x2", (d) => x(d))
        .attr("y1", margin.top)
        .attr("y2", height - margin.bottom)
        .attr("stroke", colors.grid),
    );

  svg
    .append("g")
    .selectAll("rect")
    .data(grouped)
    .join("rect")
    .attr("x", margin.left)
    .attr("y", (d) => y(d.activity))
    .attr("width", (d) => x(d.count) - margin.left)
    .attr("height", y.bandwidth())
    .attr("rx", 10)
    .attr("fill", colors.activity);

  svg
    .append("g")
    .selectAll("text.label")
    .data(grouped)
    .join("text")
    .attr("x", margin.left - 8)
    .attr("y", (d) => y(d.activity) + y.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .attr("font-size", 11)
    .attr("fill", colors.text)
    .text((d) => d.activity);

  svg
    .append("g")
    .selectAll("text.value")
    .data(grouped)
    .join("text")
    .attr("x", (d) => x(d.count) + 6)
    .attr("y", (d) => y(d.activity) + y.bandwidth() / 2 + 4)
    .attr("font-size", 11)
    .attr("fill", colors.muted)
    .text((d) => d.count);
}

function renderUser(rows) {
  document.getElementById("profileCopy").textContent = profileText(rows);
  renderSummary(rows);
  renderRecoveryTrend(rows);
  renderSleepStages(rows);
  renderActivityMix(rows);
}

d3.csv("../whoop_fitness_dataset_100k.csv", (row) => ({
  user_id: row.user_id,
  date: parseDate(row.date),
  age: +row.age,
  gender: row.gender,
  fitness_level: row.fitness_level,
  primary_sport: row.primary_sport,
  recovery_score: +row.recovery_score,
  sleep_hours: +row.sleep_hours,
  light_sleep_hours: +row.light_sleep_hours,
  rem_sleep_hours: +row.rem_sleep_hours,
  deep_sleep_hours: +row.deep_sleep_hours,
  hrv: +row.hrv,
  resting_heart_rate: +row.resting_heart_rate,
  hrv_baseline: +row.hrv_baseline,
  rhr_baseline: +row.rhr_baseline,
  activity_type: row.activity_type,
  workout_completed: +row.workout_completed,
}))
  .then((rows) => {
    const grouped = d3.group(rows, (row) => row.user_id);
    const users = chosenUsers.filter((userId) => grouped.has(userId));
    const select = document.getElementById("userSelect");

    users.forEach((userId) => {
      const option = document.createElement("option");
      option.value = userId;
      option.textContent = userId;
      select.appendChild(option);
    });

    function renderSelected() {
      const selected = grouped.get(select.value) || grouped.get(users[0]);
      selected.sort((a, b) => d3.ascending(a.date, b.date));
      renderUser(selected);
    }

    select.value = users[0];
    select.addEventListener("change", renderSelected);
    renderSelected();
  })
  .catch((error) => {
    document.body.innerHTML = `<pre style="padding:24px;font-family:Arial,sans-serif;">Failed to load Whoop dataset.\n${error}</pre>`;
  });
