"use strict";

const themeToggle = document.getElementById("theme");
const root = document.documentElement;
function setTheme(theme) {
  root.dataset.theme = theme;
  const next = theme === "dark" ? "light" : "dark";
  themeToggle.setAttribute("aria-label", "Switch to " + next + " theme");
  themeToggle.querySelector(".theme-text").textContent = next === "light" ? "Light" : "Dark";
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#111612" : "#f7f8f1";
}
try {
  if (localStorage.getItem("mahi-theme") === "light") setTheme("light");
} catch {}
themeToggle.addEventListener("click", () => {
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try { localStorage.setItem("mahi-theme", theme); } catch {}
});

const clock = document.getElementById("local-time");
const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
function updateClock() {
  clock.textContent = formatter.format(new Date()) + " GMT+6";
}
updateClock();
setInterval(updateClock, 15000);

const projects = {
  neighbour: {
    title:"NeighbourNest",
    kind:"Team project · Front-end",
    overview:"A front-end prototype for a neighbourhood bulletin board. The team built it using HTML, CSS and JavaScript.",
    features:[
      "Create a post with a title, description, and optional image.",
      "Browse neighbourhood announcements through a simple feed.",
      "Use a demo sign-in and navigate between the main pages."
    ],
    note:"Course project. The demo sign-in and posting features run in the browser.",
    link:"https://github.com/FahimAbid03/neighbournest",
    linkText:"View source on GitHub"
  },
  commerce: {
    title:"CommercePlan",
    kind:"Web tool · Prototype",
    overview:"A planning tool for an e-commerce website, from initial hosting decisions to a client-ready cost estimate.",
    features:[
      "Compare hosting routes, domains, technology stacks, and renewal costs.",
      "Define what the store needs at launch and what can wait.",
      "Build a quotation and record why you chose a particular setup."
    ],
    note:"The demo starts with editable example prices. Projects are saved in your browser.",
    link:"./commerceplan.html",
    linkText:"Open CommercePlan demo"
  }
};
const modal = document.getElementById("case-study");
const link = document.getElementById("case-link");
function showProject(key) {
  const project = projects[key];
  if (!project) return;
  document.getElementById("case-kind").textContent = project.kind;
  document.getElementById("case-title").textContent = project.title;
  document.getElementById("case-overview").textContent = project.overview;
  document.getElementById("case-note").textContent = project.note;
  const items = project.features.map(feature => {
    const item = document.createElement("li");
    item.textContent = feature;
    return item;
  });
  document.getElementById("case-features").replaceChildren(...items);
  link.href = project.link;
  link.replaceChildren(project.linkText + " ");
  const arrow = document.createElement("span");
  arrow.textContent = "↗";
  arrow.setAttribute("aria-hidden","true");
  link.append(arrow);
  link.hidden = false;
  modal.showModal();
}
document.querySelectorAll("[data-project]").forEach(button => {
  button.addEventListener("click", () => showProject(button.dataset.project));
});
document.getElementById("close-case").addEventListener("click", () => modal.close());
modal.addEventListener("click", event => {
  if (event.target === modal) modal.close();
});

const canvas = document.getElementById("orbit");
const control = document.getElementById("orbit-control");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const ctx = canvas.getContext("2d");
if (!ctx) control.hidden = true;
else {
  const center = {width:0,height:0};
  const pointer = {x:0,y:0};
  const controlIcon = control.querySelector("span");
  let stopped = motion.matches;
  let inView = true;
  let frame = 0;
  let last = 0;
  let rotation = .55;
  const tau = Math.PI * 2;
  const rows = 29;
  const columns = 83;
  const mesh = Array.from({length:rows}, (_, row) => {
    const latitude = Math.PI * (row + 1) / (rows + 1);
    return Array.from({length:columns}, (_, column) => {
      const longitude = tau * column / (columns - 1);
      const lobe = .93 + .08 * Math.sin(5 * longitude + 2 * latitude) + .075 * Math.cos(4 * latitude + 3 * longitude);
      return [
        Math.sin(latitude) * Math.cos(longitude) * lobe,
        Math.cos(latitude) * lobe,
        Math.sin(latitude) * Math.sin(longitude) * lobe
      ];
    });
  });

  function layout() {
    const box = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    center.width = box.width;
    center.height = box.height;
    canvas.width = Math.max(1, Math.round(box.width * pixelRatio));
    canvas.height = Math.max(1, Math.round(box.height * pixelRatio));
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw();
  }

  function draw() {
    const width = center.width;
    const height = center.height;
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const x = width * .5;
    const y = height * .5;
    const scale = Math.min(width,height) * .325;
    const sin = Math.sin(rotation + pointer.x);
    const cos = Math.cos(rotation + pointer.x);
    const tilt = .47 + pointer.y;
    const sinTilt = Math.sin(tilt);
    const cosTilt = Math.cos(tilt);
    const project = ([a,b,c]) => {
      const depth = c * cos - a * sin;
      const side = a * cos + c * sin;
      const up = b * cosTilt - depth * sinTilt;
      const z = b * sinTilt + depth * cosTilt;
      const focal = 1 + z * .14;
      return [x + side * scale * focal, y + up * scale * focal, z];
    };
    ctx.lineWidth = .8;
    ctx.strokeStyle = "#9aca7460";
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.ellipse(x, y, scale * 1.39, scale * .63, -.39, 0, tau);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#d0ec9050";
    ctx.beginPath();
    ctx.moveTo(x-scale*1.21,y);
    ctx.lineTo(x+scale*1.21,y);
    ctx.moveTo(x,y-scale*1.12);
    ctx.lineTo(x,y+scale*1.12);
    ctx.stroke();

    for (const loop of mesh) {
      let former;
      for (const point of loop) {
        const current = project(point);
        if (former) {
          const depth = (former[2] + current[2]) / 2;
          const alpha = depth > 0 ? .39 + depth * .53 : Math.max(.07, .23 + depth * .19);
          ctx.strokeStyle = "rgba(223,250,136," + Math.min(.93,alpha) + ")";
          ctx.lineWidth = depth > 0 ? 1 : .68;
          ctx.beginPath();
          ctx.moveTo(former[0],former[1]);
          ctx.lineTo(current[0],current[1]);
          ctx.stroke();
        }
        former = current;
      }
    }
    for (const [offsetX,offsetY] of [[-1.31,.32],[1.17,-.48],[.82,.91]]) {
      const px=x + offsetX*scale;
      const py=y + offsetY*scale;
      ctx.fillStyle="#e2fb98";
      ctx.beginPath();
      ctx.arc(px,py,2,0,tau);
      ctx.fill();
    }
  }

  function animate(now) {
    frame = 0;
    if (stopped || !inView || document.hidden) return;
    if (last && now - last < 27) {
      frame = requestAnimationFrame(animate);
      return;
    }
    rotation += last ? Math.min(now - last, 75) * .00026 : 0;
    last = now;
    draw();
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    control.setAttribute("aria-pressed", String(stopped));
    control.setAttribute("aria-label", stopped ? "Play orbit animation" : "Pause orbit animation");
    controlIcon.textContent = stopped ? "▶" : "Ⅱ";
    if (stopped || !inView || document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      return;
    }
    if (!frame) frame = requestAnimationFrame(animate);
  }
  canvas.parentElement.addEventListener("pointermove", event => {
    if (stopped || event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - box.x) / box.width - .5) * .6;
    pointer.y = ((event.clientY - box.y) / box.height - .5) * .55;
  });
  canvas.parentElement.addEventListener("pointerleave", () => {
    pointer.x = 0;
    pointer.y = 0;
  });
  control.addEventListener("click", () => {
    stopped = !stopped;
    sync();
  });
  motion.addEventListener("change", () => {
    stopped = motion.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  if ("IntersectionObserver" in window) {
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    visibility.observe(canvas);
  }
  if ("ResizeObserver" in window) new ResizeObserver(layout).observe(canvas);
  else window.addEventListener("resize", layout);
  layout();
  sync();
}

