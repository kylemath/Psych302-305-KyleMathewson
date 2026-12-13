// Shared by lab.html and course.html. Same rules as analyze.py:
// scored trials, usable = 1, correct = 1, RT 150 to 2000 ms.
var CELLS = ["sparse_predictable", "sparse_unpredictable", "dense_predictable", "dense_unpredictable"];
function analyse(rows) {
  var by = {}, out = { cells: {} };
  CELLS.forEach(function (c) { by[c] = { rt: [], err: 0, miss: 0, n: 0 }; });
  rows.forEach(function (r) {
    var b = by[r.condition];
    if (!b || +r.practice) return;
    b.n++;
    if (!+r.responded) { b.miss++; return; }
    if (!+r.usable) return;
    if (!+r.correct) { b.err++; return; }
    if (+r.rt >= 150 && +r.rt <= 2000) b.rt.push(+r.rt);
  });
  CELLS.forEach(function (c) {
    var x = by[c].rt, m = x.reduce(function (s, v) { return s + v; }, 0) / x.length,
      sd = Math.sqrt(x.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / (x.length - 1));
    out.cells[c] = { n: x.length, mean: m, sd: sd, se: sd / Math.sqrt(x.length), err: by[c].err, miss: by[c].miss, total: by[c].n };
  });
  var M = function (c) { return out.cells[c].mean; };
  var sc = rows.filter(function (r) { return !+r.practice; })[0] || {}, has = function (v) { return v !== undefined && v !== ""; };
  out.before = has(sc.rating_before) ? +sc.rating_before : null; out.after = has(sc.rating_after) ? +sc.rating_after : null;
  out.ok = CELLS.every(function (c) { return out.cells[c].n > 1; });
  out.density = (M(CELLS[2]) + M(CELLS[3]) - M(CELLS[0]) - M(CELLS[1])) / 2;
  out.surprise = (M(CELLS[1]) + M(CELLS[3]) - M(CELLS[0]) - M(CELLS[2])) / 2;
  return out;
}
function label(c) { return c.replace("_", ", "); }
function ms(v) { return (v >= 0 ? "+" : "") + Math.round(v) + " ms"; }
function report(a) {
  if (!a.ok) return "<p>Not enough usable trials in every condition yet.</p>";
  var top = Math.max.apply(null, CELLS.map(function (c) { return a.cells[c].mean + 2 * a.cells[c].se; })), s = '<svg viewBox="0 0 640 220" role="img" aria-label="Mean reaction time in each condition" width="100%">';
  CELLS.forEach(function (c, i) {
    var k = a.cells[c], y = 12 + i * 52, w = 380 * k.mean / top, e = 380 * 1.96 * k.se / top;
    s += '<text x="0" y="' + (y + 22) + '" fill="#F2EEE3" font-size="15">' + label(c) + '</text><rect x="165" y="' + y + '" width="' + w + '" height="32" fill="' + (i < 2 ? "#4f7a8c" : "#C8A35B") + '"/><path d="M' + (165 + w - e) + " " + (y + 16) + "h" + 2 * e + '" stroke="#fff" stroke-width="2"/><text x="' + (172 + w + e) + '" y="' + (y + 22) + '" fill="#F2EEE3" font-size="15">' + Math.round(k.mean) + " ms</text>";
  });
  s += '</svg><div class="scroll"><table><tr><th>Condition<th>Usable n<th>Mean<th>SD<th>Errors<th>Misses</tr>';
  CELLS.forEach(function (c) { var k = a.cells[c]; s += "<tr><td>" + label(c) + "<td>" + k.n + "<td>" + Math.round(k.mean) + " ms<td>" + Math.round(k.sd) + "<td>" + k.err + "<td>" + k.miss + "</tr>"; });
  s += "</table></div>";
  if (a.before !== null && a.after !== null) s += "<p>Overstimulation rating: <b>" + a.before + "</b> before, <b>" + a.after + "</b> after (0 to 10). The four conditions were mixed, so this rating cannot say which condition changed it.</p>";
  s += "<p>Density effect (dense minus sparse): <b>" + ms(a.density) + "</b>. Unpredictability effect (unpredictable minus predictable): <b>" + ms(a.surprise) + "</b>.</p>";
  s += "<p>The prediction was a positive density effect that is larger than the unpredictability effect. In this run the averages " + (a.density > 0 && a.density > a.surprise ? "went that way." : "did not go that way.") + "</p><p class=dim>Bars are means, white lines are 95% intervals across trials. One person and one session cannot show that a difference is real in general.</p>";
  return s;
}
