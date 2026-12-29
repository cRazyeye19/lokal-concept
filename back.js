// The back cover: finds today in Mati, drops the needle on the current time, and puts a drink on Friday.
//
// Uses, but never reassigns:
//   from app.js: $, calm, params
//   from mural.js: DISHES
(() => {
  const week = $("week"), rows = [...week.children]; // Monday first
  // The hours are set once: --open in style.css, and --close on each day in index.html
  const hours = (e, name) => Number(getComputedStyle(e).getPropertyValue(name));
  const OPEN = hours(week, "--open"), closes = (i) => hours(rows[i], "--close");
  const along = (hour) => `${((hour - OPEN) / (24 - OPEN)) * 100}%`;
  const say = (hour) => {
    if (hour === 24) return "midnight";
    const m = Math.round((hour % 1) * 60);
    return `${Math.floor(hour) % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${hour < 12 ? "AM" : "PM"}`;
  };
  const needle = document.createElement("span");
  needle.className = "needle"; needle.setAttribute("aria-hidden", "true");

  // ?at=5,20.5 pretends it is Friday (Monday is 1), 8:30 PM, for checking the layout.
  function time() {
    // Anything that is not a real day and hour is ignored.
    const [d, h] = (params.get("at") || "").split(",").map(Number);
    if ([1, 2, 3, 4, 5, 6, 7].includes(d) && h >= 0 && h < 24) return { day: d - 1, hour: h };
    const mati = new Date(Date.now() + 8 * 3600e3); // UTC+8 all year
    return { day: (mati.getUTCDay() + 6) % 7, hour: mati.getUTCHours() + mati.getUTCMinutes() / 60 };
  }
  function update() {
    const { day, hour } = time(), end = closes(day);
    rows.forEach((r, i) => { r.classList.toggle("today", i === day); i === day ? r.setAttribute("aria-current", "date") : r.removeAttribute("aria-current"); });
    rows[day].append(needle);
    needle.style.setProperty("--at", along(Math.max(OPEN, Math.min(end, hour))));
    const m = Math.round(hour * 60), h = Math.floor(m / 60) % 24;
    const said = `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
    const state = hour < OPEN ? `The needle drops at ${say(OPEN)}.` : hour >= end ? `That was the last song. Back at ${say(OPEN)}.` : `Should be playing until ${say(end)}.`;
    $("clock").textContent = `It’s ${said} in Mati. ${state}`;
  }
  update(); setInterval(update, 30000);

  // One drawing on wide screens, a thinner one where the gap is narrow
  const narrow = matchMedia("(max-width: 46rem)");
  function pour() {
    week.querySelector(".round")?.remove();
    const list = DISHES[narrow.matches ? "beer" : "bucket"], xs = [], ys = [];
    for (const [, , p] of list) p.forEach((v, k) => (k % 2 ? ys : xs).push(v));
    const x = Math.min(...xs), y = Math.min(...ys);
    // One flat image, so the bars can animate without redrawing every shard
    const wide = Math.max(...xs) - x, tall = Math.max(...ys) - y, img = new Image();
    img.className = "round"; img.alt = "";
    img.style.setProperty("--usual", along(closes(3))); // it stands just past where Thursday ends
    img.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${wide * 700}" height="${tall * 700}" viewBox="${x} ${y} ${wide} ${tall}">${list.map(([c, , p]) => `<polygon fill="${c}" stroke="${c}" stroke-width=".002" points="${p.join(" ")}"/>`).join("")}</svg>`);
    rows[4].append(img);
  }
  pour(); narrow.addEventListener("change", pour);

  if (!calm) {
    week.classList.add("wait");
    // Watches the section, because a fully clipped element never counts as visible
    new IntersectionObserver(([e], me) => { if (e.isIntersecting) { week.classList.remove("wait"); me.disconnect(); } }, { rootMargin: "0px 0px -35% 0px" }).observe($("back"));
  }
})();