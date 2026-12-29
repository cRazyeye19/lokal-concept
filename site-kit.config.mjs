// What the site-kit check should look at on this site, beyond the page as it opens.
const must = (ok, message) => { if (!ok) throw new Error(message); };
const side = (p) => p.evaluate(() => document.body.dataset.side);
const playing = (p) => p.evaluate(() => document.querySelector("[aria-current] .name")?.textContent);
const jump = (track) => async (p) => p.evaluate((i) => { const m = document.getElementById("menu"), end = document.getElementById("back").offsetTop - document.getElementById("stage").offsetHeight; scrollTo({ top: m.offsetTop + ((end - m.offsetTop) * (i + 0.5)) / 5, behavior: "instant" }); }, track);
const back = async (p) => { await p.evaluate(() => document.getElementById("back").scrollIntoView({ behavior: "instant" })); if (!(await p.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches))) await p.waitForTimeout(1600); };

export default {
  settle: 2400,
  states: [
    { name: "Side A opening" },
    { name: "Side B opening", query: "?side=b" },
    { name: "Side A menu", run: jump(3), repeat: true },
    { name: "Side B menu", query: "?side=b", run: jump(2), repeat: true },
    { name: "Back cover on a Wednesday", query: "?at=3,14", run: back, repeat: true },
    { name: "Back cover on a Friday night", query: "?at=5,20.5", run: back, repeat: true },
  ],
  tests: [
    { name: "The A flips the record by click and by keyboard", run: async (p) => {
      await p.click("#flip"); await p.waitForTimeout(2500); must((await side(p)) === "b", "click did not reach Side B");
      await p.focus("#flip"); await p.keyboard.press("Enter"); await p.waitForTimeout(2500); must((await side(p)) === "a", "Enter did not return to Side A");
    } },
    { name: "Dragging the record flips it, a tiny drag does not", run: async (p) => {
      await p.mouse.move(400, 300); await p.mouse.down(); await p.mouse.move(700, 80, { steps: 12 }); await p.mouse.move(950, 160, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(2500); must((await side(p)) === "b", "drag did not flip");
      await p.mouse.move(400, 300); await p.mouse.down(); await p.mouse.move(420, 285, { steps: 5 }); await p.waitForTimeout(200); await p.mouse.up(); await p.waitForTimeout(2500); must((await side(p)) === "b", "tiny drag flipped it");
    } },
    { name: "The menu link, scrolling, and clicking all play the right dish", run: async (p) => {
      await p.click("text=See the menu"); await p.waitForTimeout(2000); must((await playing(p)) === "Coffee", "menu did not open on Coffee");
      const seen = [await playing(p)]; await p.mouse.move(700, 450);
      for (let i = 0; i < 24; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(140); const n = await playing(p); if (seen.at(-1) !== n) seen.push(n); }
      must(seen.join() === "Coffee,Tocilog,Kare-kare,Baby back ribs,Mais con yelo", "scroll order was " + seen);
      await p.click('[data-dish="tocilog"]'); await p.waitForTimeout(2500); must((await playing(p)) === "Tocilog", "click played " + (await playing(p)));
    } },
    { name: "Scrolling always settles on a whole picture", run: async (p) => {
      await jump(1)(p); await p.mouse.move(700, 450); for (let i = 0; i < 9; i++) { await p.mouse.wheel(0, i % 3 ? 260 : -140); await p.waitForTimeout(70); } await p.waitForTimeout(2200);
      const on = await p.evaluate(() => [...document.querySelectorAll('[data-list="a"] .name')].map((e) => +e.style.getPropertyValue("--on"))); must(on.every((v) => v === 0 || v === 1), "stopped at " + on);
    } },
    { name: "The record and the last dish hold still while the back cover slides over", run: async (p) => {
      const look = async (part) => {
        await p.evaluate((k) => { const H = document.getElementById("stage").offsetHeight; scrollTo({ top: document.getElementById("back").offsetTop - H + H * k, behavior: "instant" }); }, part); await p.waitForTimeout(2000);
        // The lowest painted row of the canvas is the bottom of the record
        return p.evaluate(() => { const d = document.getElementById("disc"), px = d.getContext("2d").getImageData(0, 0, d.width, d.height).data; let i = px.length - 1; while (i > 0 && !px[i]) i -= 4; return { bottom: Math.floor(i / 4 / d.width), dish: document.querySelector("[aria-current] .name")?.textContent, list: getComputedStyle(document.querySelector(".sleeve")).opacity }; });
      };
      const before = JSON.stringify(await look(0)), during = JSON.stringify(await look(0.6)); must(before === during && before.includes("Mais con yelo"), `${before} became ${during}`);
    } },
    ...[["1,6", "drops at 7"], ["1,20.9", "until 9 PM"], ["1,21", "last song"], ["6,23.9", "until midnight"]].map(([q, words]) => ({ name: `Hours are right at ${q}`, query: "?at=" + q, run: async (p) => must((await p.textContent("#clock")).includes(words), await p.textContent("#clock")) })),
    { name: "Touch: swiping up from the face scrolls and does not turn the record", touch: true, run: async (p, finger) => {
      await finger.swipe([195, 300], [200, 60]);
      must((await p.evaluate(() => scrollY)) > 80, "the page did not scroll"); await p.waitForTimeout(1500); must((await side(p)) === "a", "the record turned");
    } },
    { name: "Touch: dragging sideways turns the record and does not scroll", touch: true, run: async (p, finger) => {
      await finger.swipe([70, 260], [330, 250]); await p.waitForTimeout(2200);
      must((await side(p)) === "b", "the record did not turn"); must((await p.evaluate(() => scrollY)) < 5, "the page scrolled");
    } },
    { name: "Touch: tapping the A turns it there and back", touch: true, run: async (p, finger) => {
      await finger.tap("#flip"); await p.waitForTimeout(2500); must((await side(p)) === "b", "first tap"); await finger.tap("#flip"); await p.waitForTimeout(2500); must((await side(p)) === "a", "second tap");
    } },
    { name: "Touch: tapping a dish plays it", touch: true, run: async (p, finger) => {
      await jump(0)(p); await p.waitForTimeout(1500); await finger.tap('[data-dish="ribs"]'); await p.waitForTimeout(2500); must((await playing(p)) === "Baby back ribs", "played " + (await playing(p)));
    } },
    { name: "The whole menu fits on a small phone after opening and after each flip", size: [320, 568], touch: true, run: async (p, finger) => {
      const spill = () => p.evaluate(() => Math.round(document.querySelector(".small").getBoundingClientRect().bottom - document.getElementById("stage").getBoundingClientRect().bottom));
      const seen = [await spill()]; for (let i = 0; i < 2; i++) { await finger.tap("#flip"); await p.waitForTimeout(2500); seen.push(await spill()); }
      must(seen.every((v) => v <= -8), "distance past the bottom edge: " + seen.join(", "));
    } },
    { name: "The menu record is drawn before anyone scrolls to it, and again after a flip", run: async (p) => {
      const drawn = () => p.evaluate(() => { const d = document.getElementById("disc"), px = d.getContext("2d").getImageData(0, 0, d.width, d.height).data; let sum = 0; for (let i = 0; i < px.length; i += 4) sum = (sum * 31 + px[i] + px[i + 3]) | 0; return px.some(Boolean) && sum; });
      const first = await drawn(); must(first, "nothing drawn after opening");
      await p.click("#flip"); await p.waitForTimeout(2500); const second = await drawn(); must(second && second !== first, "still showing the other side after a flip");
    } },
    { name: "Turning on reduced motion while the page is open stops the animation right away", run: async (p) => {
      const angles = () => p.evaluate(() => [angle, target]);
      await p.click("#flip"); await p.waitForTimeout(150); await p.emulateMedia({ reducedMotion: "reduce" }); await p.waitForTimeout(100);
      let [now, goal] = await angles(); must(now === goal && (await side(p)) === "b", `a turn in progress was at ${now}, not ${goal}`);
      await p.click("#flip"); await p.waitForTimeout(50); [now, goal] = await angles(); must(now === goal && (await side(p)) === "a", `a new turn was at ${now}, not ${goal}`);
      await p.emulateMedia({ reducedMotion: "no-preference" }); await p.waitForTimeout(100); await p.click("#flip"); await p.waitForTimeout(150); [now, goal] = await angles(); must(now !== goal, "motion did not come back");
    } },
    ...["9,1", "0,12", "5", "5,99", "x,y"].map((q) => ({ name: `An impossible time is ignored: ${q}`, query: "?at=" + q, run: async (p) => must(/^It’s \d+:\d\d [AP]M in Mati/.test(await p.textContent("#clock")), await p.textContent("#clock")) })),
    { name: "The written hours match the drawn hours", run: async (p) => {
      const bad = await p.evaluate(() => {
        const hour = (text) => { if (/midnight/i.test(text)) return 24; const [, h, m, half] = text.match(/(\d+)(?::(\d+))? (AM|PM)/); return (h % 12) + (m || 0) / 60 + (half === "PM" ? 12 : 0); };
        const set = (e, name) => Number(getComputedStyle(e).getPropertyValue(name)), week = document.getElementById("week"), open = set(week, "--open");
        const wrong = [...week.children].filter((r) => hour(r.querySelector(".till").textContent) !== set(r, "--close") || hour(r.querySelector(".day + .hidden").textContent) !== open).map((r) => r.textContent);
        if (hour(document.querySelector(".axis span").textContent) !== open) wrong.push("the label above the bars"); return wrong;
      }); must(!bad.length, bad.join("; "));
    } },
    { name: "Drawing and layout agree on when the record sits above the list", run: async (p) => {
      const bad = [];
      for (const [w, h, above] of [[390, 844, true], [736, 900, true], [737, 730, false], [736, 500, false], [900, 900, true], [901, 900, false], [844, 390, false], [320, 480, true]]) {
        await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
        const seen = await p.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue("--stacked").trim() === "1", document.querySelector(".sleeve").offsetLeft === 0]);
        if (seen.some((v) => v !== above)) bad.push(`${w}x${h}: ${seen}`);
      }
      must(!bad.length, bad.join("; "));
    } },
    { name: "The record never covers the words, on either side", run: async (p) => {
      const bad = [];
      for (const [w, h] of [[390, 844], [361, 686], [390, 664], [360, 560], [320, 480], [735, 900], [820, 1180], [844, 390], [1024, 600], [1440, 900]]) {
        await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
        const gap = await p.evaluate(() => Math.min(...[...document.querySelectorAll(".copy .line, .copy .aside")].map((e) => { const W = wall.offsetWidth, H = wall.offsetHeight; return Math.hypot(Math.max(e.offsetLeft - W / 2, 0, W / 2 - e.offsetLeft - e.offsetWidth), H - e.offsetTop - e.offsetHeight) - radius; })));
        if (gap < 8) bad.push(`${w}x${h}: ${Math.round(gap)}px`);
      }
      must(!bad.length, bad.join(", "));
    } },
    { name: "Day names stay inside their color on a small phone", query: "?at=3,12", size: [320, 640], run: async (p) => {
      const bad = await p.evaluate(() => [...document.getElementById("week").children].filter((r) => { const R = r.getBoundingClientRect(); return r.querySelector(".day").getBoundingClientRect().right > R.left + R.width * 0.6 || r.querySelector(".till").getBoundingClientRect().left < R.left + R.width * 0.625; }).map((r) => r.textContent)); must(!bad.length, bad.join());
    } },
  ],
};
