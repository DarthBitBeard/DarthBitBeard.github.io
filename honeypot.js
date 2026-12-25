/* Honeypot findings page: point at, tap, or arrow through the hourly chart to
   read each hour. The same figures are in the table under the chart. */
(function () {
  var plot = document.getElementById("heatPlot");
  var grid = document.getElementById("heatGrid");
  if (!plot || !grid) { return; }

  var hours = [].map.call(grid.tHead.rows[0].cells, function (cell) { return cell.textContent.trim(); });
  var rows = [].slice.call(grid.tBodies[0].rows);
  var tip = document.createElement("div");
  tip.className = "heat-tip";
  tip.hidden = true;
  var count = document.createElement("strong");
  var when = document.createElement("span");
  tip.appendChild(count);
  tip.appendChild(when);
  plot.appendChild(tip);

  /* What the keyboard lands on is also read out. */
  var spoken = document.createElement("p");
  spoken.className = "sr-only";
  spoken.setAttribute("aria-live", "polite");
  plot.appendChild(spoken);

  var on = null;
  function isHour(cell) { return !!cell && cell.tagName === "TD" && cell.textContent.trim() !== ""; }

  function show(cell) {
    if (cell === on) { return; }
    if (on) { on.classList.remove("is-on"); }
    on = cell;
    cell.classList.add("is-on");
    count.textContent = Number(cell.textContent).toLocaleString("en-US") + " attacks";
    when.textContent = cell.parentNode.cells[0].textContent + ", " + hours[cell.cellIndex];
    tip.hidden = false;
    var box = plot.getBoundingClientRect();
    var at = cell.getBoundingClientRect();
    var x = at.left - box.left + at.width / 2 - tip.offsetWidth / 2;
    var y = at.top - box.top - tip.offsetHeight - 8;
    tip.style.left = Math.max(0, Math.min(x, box.width - tip.offsetWidth)) + "px";
    tip.style.top = y + "px";
  }
  function hide() {
    if (on) { on.classList.remove("is-on"); }
    on = null;
    tip.hidden = true;
  }

  function fromPointer(event) {
    var cell = event.target.closest ? event.target.closest("td") : null;
    if (isHour(cell)) { show(cell); } else if (!cell) { hide(); }
  }
  grid.addEventListener("pointermove", fromPointer);
  grid.addEventListener("pointerdown", fromPointer);
  plot.addEventListener("pointerleave", function (event) { if (event.pointerType === "mouse") { hide(); } });
  document.addEventListener("pointerdown", function (event) { if (!plot.contains(event.target)) { hide(); } });

  plot.tabIndex = 0;
  plot.setAttribute("role", "group");
  plot.setAttribute("aria-label", "Hourly attacks. Use the arrow keys to read each hour.");
  var moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
  plot.addEventListener("keydown", function (event) {
    if (event.key === "Escape") { hide(); return; }
    var move = moves[event.key];
    if (!move || event.ctrlKey || event.altKey || event.metaKey) { return; }
    event.preventDefault();
    var next = on
      ? (rows[rows.indexOf(on.parentNode) + move[0]] || { cells: [] }).cells[on.cellIndex + move[1]]
      : grid.querySelector(".is-high");
    if (!isHour(next)) { return; }
    show(next);
    spoken.textContent = count.textContent + ", " + when.textContent;
  });
  plot.addEventListener("blur", hide);
})();
