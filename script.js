// ---------- The DevOps loop ----------
// One continuous path: two circles of radius 150 joined by crossing diagonals.
// It starts at the centre and runs Release > Deploy > Operate > Monitor > Plan > Code > Build > Test.
const TRACK = "M0 0L106-106A150 150 0 1 1 106 106L-106-106A150 150 0 1 0-106 106Z";
const OVER = "M-106 106L106-106"; // the strand that passes on top
const QUARTER = 235.6;            // length of a quarter circle
const TOTAL = 6 * QUARTER + 600;

const STAGES = {
  deploy:  { d: "M106-106A150 150 0 0 1 318-106",   text: "Amazon ECS services, Docker Compose on self-hosted runners, and Ansible." },
  operate: { d: "M318-106A150 150 0 0 1 318 106",   text: "Linux servers behind Nginx and Apache, with DNS, SSL/TLS and Fastly." },
  monitor: { d: "M318 106A150 150 0 0 1 106 106",   text: "CloudWatch, Prometheus and Grafana." },
  plan:    { d: "M106 106L-106-106",                text: "AWS infrastructure written as code in Terraform." },
  code:    { d: "M-106-106A150 150 0 0 0-318-106",  text: "Bash automation, versioned in Git and Bitbucket." },
  build:   { d: "M-318-106A150 150 0 0 0-318 106",  text: "GitHub Actions and Jenkins pipelines that produce Docker images." },
  test:    { d: "M-318 106A150 150 0 0 0-106 106",  text: "Code quality and security scanning with SonarQube, SCA and DAST." },
  release: { d: OVER,                               text: "Docker images published to GitHub Container Registry." },
};

// Where each stage ends along the track.
const ENDS = [["release", 150]];
for (const name of ["deploy", "operate", "monitor", "plan", "code", "build", "test"]) {
  ENDS.push([name, ENDS.at(-1)[1] + (name === "plan" ? 300 : QUARTER)]);
}
const stageAt = (pos) => ENDS.find(([, end]) => pos < end)?.[0] ?? "release";
const middleOf = (name) => {
  if (name === "release") return 0;
  const i = ENDS.findIndex(([n]) => n === name);
  return (ENDS[i - 1][1] + ENDS[i][1]) / 2;
};

const title = (s) => s[0].toUpperCase() + s.slice(1);
const TAILS = Array.from({ length: 12 }, (_, i) => 190 - i * 15); // stacked lengths make the light fade out behind it

// Invisible curves that the labels sit on.
document.body.insertAdjacentHTML("afterbegin", `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <path id="on-code" d="M-353 0A141 141 0 0 1-71 0"/>
    <path id="on-build" d="M-212 141A141 141 0 0 1-212-141"/>
    <path id="on-test" d="M-371 0A159 159 0 0 0-53 0"/>
    <path id="on-deploy" d="M71 0A141 141 0 0 1 353 0"/>
    <path id="on-operate" d="M212-141A141 141 0 0 1 212 141"/>
    <path id="on-monitor" d="M53 0A159 159 0 0 0 371 0"/>
  </defs></svg>`);

function createLoop(host, interactive) {
  const stage = (name) => {
    const label = !interactive ? "" : // the watermark has no words
      name === "plan" ? `<text transform="translate(-65 -65) rotate(45)" y="9">PLAN</text>` :
      name === "release" ? `<text transform="rotate(-45)" y="9">RELEASE</text>` :
      `<text><textPath href="#on-${name}" startOffset="50%">${name.toUpperCase()}</textPath></text>`;
    const attrs = interactive ? `role="button" tabindex="0" aria-pressed="false" aria-label="${title(name)}"` : "";
    return `<g class="stage" data-name="${name}" ${attrs}><path class="seg" d="${STAGES[name].d}"/>${label}</g>`;
  };
  const chevron = (cx, angle, dir) =>
    `<path class="chevron" transform="translate(${cx} 0) rotate(${angle}) translate(150 0)" d="M-31 ${-9 * dir}L0 ${9 * dir}L31 ${-9 * dir}"/>`;
  const light = (d, cls) => TAILS.map(() => `<path class="light ${cls}" d="${d}"/>`).join("");
  const core = (x, word) =>
    `<g class="core"><circle cx="${x}" r="98"/>${[34, 27, 20, 13, 7].map((w) => `<text class="halo" stroke-width="${w}" x="${x}" y="25">${word}</text>`).join("")}<text x="${x}" y="25">${word}</text></g>`;

  host.innerHTML = `
    <svg viewBox="-405 -200 810 400" ${interactive ? 'role="group" aria-label="DevOps loop"' : ""}>
      <path class="glow g1" d="${TRACK}"/><path class="glow g2" d="${TRACK}"/>
      <path class="edge" d="${TRACK}"/><path class="band" d="${TRACK}"/>
      ${light(TRACK, "main")}
      ${["plan", "code", "build", "test", "deploy", "operate", "monitor"].map(stage).join("")}
      ${chevron(-212, -135, -1)}${chevron(-212, 135, -1)}${chevron(212, -45, 1)}${chevron(212, 45, 1)}
      <path class="shade" d="M-58 58L58-58"/>
      <path class="edge" d="${OVER}"/><path class="band" d="${OVER}"/>
      ${light(OVER, "over")}
      ${stage("release")}
      ${interactive ? core(-212, "Dev") + core(212, "Ops") : ""}
    </svg>`;

  const main = host.querySelectorAll(".light.main");
  const over = host.querySelectorAll(".light.over");
  const stages = host.querySelectorAll(".stage");
  let active;

  return {
    stages,
    move(pos) {
      // The top strand is a separate path, so the light is drawn there too.
      const local = pos < TOTAL / 2 ? pos + 150 : pos - (TOTAL - 150);
      TAILS.forEach((len, i) => {
        main[i].style.strokeDasharray = `${len} ${TOTAL - len}`;
        main[i].style.strokeDashoffset = len - pos;
        over[i].style.strokeDasharray = `${len} 9999`;
        over[i].style.strokeDashoffset = len - local;
        over[i].style.visibility = local > 0 && local - len < 300 ? "visible" : "hidden";
      });
      const name = stageAt(pos);
      if (name === active) return null;
      active = name;
      stages.forEach((s) => s.classList.toggle("on", s.dataset.name === name));
      return name;
    },
  };
}

// ---------- Hero loop ----------
const heroHost = document.querySelector(".hero-loop");
const hero = createLoop(heroHost, true);
const nameEl = document.getElementById("stage-name");
const textEl = document.getElementById("stage-text");
const toggle = document.getElementById("toggle");
const LAP_SECONDS = 28;
let position = 60;
let running = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let heroVisible = true;
let frame = 0;
let last = 0;

function place(pos) {
  position = pos % TOTAL;
  const changed = hero.move(position);
  if (changed) {
    nameEl.textContent = title(changed);
    textEl.textContent = STAGES[changed].text;
  }
}
function tick(now) {
  const elapsed = Math.min(now - last, 100);
  last = now;
  place(position + (elapsed / 1000 / LAP_SECONDS) * TOTAL);
  frame = requestAnimationFrame(tick);
}
function sync() {
  toggle.textContent = running ? "Pause the loop" : "Run the loop";
  cancelAnimationFrame(frame);
  if (running && heroVisible) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
function select(name) {
  running = false;
  place(middleOf(name) + 60);
  hero.stages.forEach((s) => s.setAttribute("aria-pressed", s.dataset.name === name));
  sync();
}
hero.stages.forEach((s) => {
  s.addEventListener("click", () => select(s.dataset.name));
  s.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    select(s.dataset.name);
  });
});
toggle.addEventListener("click", () => {
  running = !running;
  hero.stages.forEach((s) => s.setAttribute("aria-pressed", "false"));
  sync();
});
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  sync();
}).observe(heroHost);
place(position);

// ---------- Watermark ----------
// Fades in as the hero loop leaves; its light follows your scroll position.
const watermarkHost = document.querySelector(".watermark");
const watermark = createLoop(watermarkHost, false);
let queued = false;
function onScroll() {
  queued = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  const progress = max > 0 ? Math.min(Math.max(scrollY / max, 0), 1) : 0;
  watermark.move((progress * TOTAL * 0.999 + 60) % TOTAL);
  // 0 at the top of the page, 1 once the hero loop is nearly gone.
  const loopEnd = heroHost.offsetTop + heroHost.offsetHeight;
  watermarkHost.style.setProperty("--show", Math.min(Math.max((scrollY / loopEnd - 0.3) / 0.6, 0), 1));
}
function queueScroll() {
  if (!queued) { queued = true; requestAnimationFrame(onScroll); }
}
addEventListener("scroll", queueScroll, { passive: true });
addEventListener("resize", queueScroll);
onScroll();

// ---------- Small loop beside each piece of work, with its stage lit ----------
document.querySelectorAll("li[data-stage]").forEach((li) => {
  const name = li.dataset.stage;
  li.insertAdjacentHTML("afterbegin", `
    <div class="tag"><svg viewBox="-400 -190 800 380" aria-hidden="true">
      <path d="${TRACK}"/><path class="lit" d="${STAGES[name].d}"/></svg>${title(name)}</div>`);
});
