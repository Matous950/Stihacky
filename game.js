const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const menu = document.getElementById("menu");
const end = document.getElementById("end");

let level = 1;
let playing = false;
let firing = false;
let startTime = 0;
const BASE_MAX_HEALTH = 1000;
let baseHealth = BASE_MAX_HEALTH;
let cannonCooldowns = [];
let bombers = [];
let bullets = [];
let rockets = [];
let particles = [];
let mouse = { x: innerWidth / 2, y: innerHeight / 2 };
const saved = JSON.parse(localStorage.getItem("groundCannonSave") || "{}");
let coins = Number(saved.coins || 0);
let upgrades = {
  firerate: Number(saved.upgrades?.firerate || 0),
  damage: Number(saved.upgrades?.damage || 0),
  cannons: Number(saved.upgrades?.cannons || 0)
};
let resumeLevel = 1;

const CANNONS = {
  standard: { name: "Základní", cost: 0, interval: 0.075, damage: 1, speed: 760, color: "#ffe6a0", size: 4 },
  gatling: { name: "Gatling", cost: 500, interval: 0.035, damage: 1, speed: 820, color: "#9cecff", size: 3 },
  heavy: { name: "Těžký", cost: 1200, interval: 0.16, damage: 3, speed: 620, color: "#ffb14a", size: 7 },
  plasma: { name: "Plazma", cost: 2500, interval: 0.09, damage: 2, speed: 900, color: "#b58cff", size: 5 }
};
let ownedCannons = new Set(saved.ownedCannons || ["standard"]);
let cannonSlots = saved.cannonSlots?.slice(0, 1 + upgrades.cannons) || ["standard"];
let slotInventory = saved.slotInventory?.slice(0, 1 + upgrades.cannons) || [["standard"]];
let pendingSlot = 0;
let missiles = 6;
let missileCooldown = 0;
const DIFFICULTIES = {
  easy: { name: "Lehká", hp: 0.75, speed: 0.75, damage: 0.7, time: 300, coin: 0.75 },
  normal: { name: "Normální", hp: 1, speed: 1, damage: 1, time: 240, coin: 1 },
  hard: { name: "Těžká", hp: 1.35, speed: 1.25, damage: 1.35, time: 180, coin: 1.5 }
};
let difficulty = DIFFICULTIES[saved.difficulty] ? saved.difficulty : "normal";

function upgradeCost(type) {
  return 100 * Math.pow(2, upgrades[type]);
}

function saveProgress() {
  localStorage.setItem("groundCannonSave", JSON.stringify({
    coins,
    upgrades,
    ownedCannons: [...ownedCannons],
    cannonSlots,
    slotInventory,
    difficulty
  }));
  refreshShop();
  bindCannonButtons();

  document.querySelectorAll(".difficulty button").forEach(button => {
    button.classList.toggle("selected", button.dataset.difficulty === difficulty);
    button.onclick = () => {
      difficulty = button.dataset.difficulty;
      document.querySelectorAll(".difficulty button").forEach(item => {
        item.classList.toggle("selected", item === button);
      });
      saveProgress();
    };
  });
}

function bindCannonButtons() {
  document.querySelectorAll(".cannon").forEach(button => {
    button.onclick = () => {
      const type = button.dataset.cannon;
      const cannon = CANNONS[type];
      if (!slotInventory[pendingSlot]) slotInventory[pendingSlot] = ["standard"];
      if (cannonSlots[pendingSlot] === type) return;
      if (!slotInventory[pendingSlot].includes(type)) {
        if (type !== "standard" && coins < cannon.cost) return;
        if (type !== "standard") coins -= cannon.cost;
        slotInventory[pendingSlot].push(type);
        ownedCannons.add(type);
      }
      cannonSlots[pendingSlot] = type;
      saveProgress();
    };
  });
}

function refreshShop() {
  document.getElementById("menuCoins").textContent = `${coins} COINŮ`;
  document.getElementById("endCoins").textContent = `${coins} COINŮ`;
  document.querySelectorAll(".upgrade[data-upgrade]").forEach(button => {
    const type = button.dataset.upgrade;
    const cost = upgradeCost(type);
    button.querySelector("b").textContent =
      `${cost} coinů • úroveň ${upgrades[type]}`;
    button.disabled = coins < cost;
  });
  document.querySelectorAll(".cannon").forEach(button => {
    const type = button.dataset.cannon;
    const cannon = CANNONS[type];
    const inventory = slotInventory[pendingSlot] || ["standard"];
    const ownedInSlot = inventory.includes(type);
    button.disabled = !ownedInSlot && type !== "standard" && coins < cannon.cost;
    button.querySelector("b").textContent =
      ownedInSlot
        ? (cannonSlots[pendingSlot] === type ? "VYBRÁNO" : "KOUPENO")
        : type === "standard" ? "ZDARMA" : `${cannon.cost} coinů`;
  });
  renderCannonSlots();
}

function renderCannonSlots() {
  const slotCount = 1 + upgrades.cannons;
  while (cannonSlots.length < slotCount) cannonSlots.push("standard");
  while (slotInventory.length < slotCount) slotInventory.push(["standard"]);
  cannonSlots.length = slotCount;
  slotInventory.length = slotCount;
  const container = document.getElementById("cannonSlots");
  container.innerHTML = "";
  cannonSlots.forEach((type, index) => {
    const button = document.createElement("button");
    button.className = `slot${index === pendingSlot ? " selected" : ""}`;
    button.innerHTML =
      `<span>SLOT ${index + 1}</span><strong>${CANNONS[type].name.toUpperCase()}</strong>`;
    button.onclick = () => {
      pendingSlot = index;
      refreshShop();
    };
    container.appendChild(button);
  });
}

document.querySelectorAll(".upgrade[data-upgrade]").forEach(button => {
  button.onclick = () => {
    const type = button.dataset.upgrade;
    const cost = upgradeCost(type);
    if (coins < cost) return;
    coins -= cost;
    upgrades[type]++;
    if (type === "cannons") {
      while (cannonSlots.length < 1 + upgrades.cannons) cannonSlots.push("standard");
      while (slotInventory.length < 1 + upgrades.cannons) slotInventory.push(["standard"]);
    }
    saveProgress();
  };
});
refreshShop();
bindCannonButtons();

document.getElementById("resetProgress").onclick = () => {
  const confirmed = window.confirm(
    "Opravdu chcete odstranit coiny, upgrady a všechna kanónová vybavení?"
  );
  if (!confirmed) return;
  localStorage.removeItem("groundCannonSave");
  coins = 0;
  upgrades = { firerate: 0, damage: 0, cannons: 0 };
  ownedCannons = new Set(["standard"]);
  cannonSlots = ["standard"];
  slotInventory = [["standard"]];
  pendingSlot = 0;
  difficulty = "normal";
  document.querySelectorAll(".difficulty button").forEach(button => {
    button.classList.toggle("selected", button.dataset.difficulty === "normal");
  });
  resumeLevel = 1;
  saveProgress();
  bindCannonButtons();
};

function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
addEventListener("resize", resize);
resize();

document.getElementById("start").onclick = () => startLevel(resumeLevel);
document.getElementById("openShop").onclick = () => {
  end.style.display = "none";
  menu.style.display = "grid";
  refreshShop();
};

addEventListener("mousemove", event => {
  mouse.x = event.clientX;
  mouse.y = event.clientY;
});
addEventListener("mousedown", event => {
  if (event.button === 0) firing = true;
  if (event.button === 2) fireRadarMissile();
});
addEventListener("mouseup", event => {
  if (event.button === 0) firing = false;
});
addEventListener("contextmenu", event => event.preventDefault());

function startLevel(number) {
  level = number;
  playing = true;
  startTime = performance.now();
  baseHealth = BASE_MAX_HEALTH;
  cannonCooldowns = cannonSlots.map(() => 0);
  missileCooldown = 0;
  missiles = 6 + upgrades.cannons;
  bullets = [];
  rockets = [];
  particles = [];
  bombers = [];

  for (let i = 0; i < level; i++) {
    const roll = Math.random();
    let bomberType = "medium";
    if (level >= 2 && roll < 0.22) {
      bomberType = "heavy";
    } else if (level >= 15 && roll < 0.58) {
      bomberType = "light";
    }

    const specs = {
      light: { hp: 2, speed: 1.25, size: 0.72, color: "#6f7d82", dodge: 1.25 },
      medium: { hp: 4, speed: 1, size: 1, color: "#3e4749", dodge: 1 },
      heavy: { hp: 8, speed: 0.55, size: 1.45, color: "#30383b", dodge: 0.55 }
    }[bomberType];
    const difficultySettings = DIFFICULTIES[difficulty];
    const hp = Math.max(
      1,
      Math.round((specs.hp + Math.floor((level - 1) / 3)) * difficultySettings.hp)
    );

    bombers.push({
      x: 170 + (i + 0.5) * (innerWidth - 340) / level,
      y: 90 + (i % 2) * 80,
      hp,
      maxHp: hp,
      type: bomberType,
      size: specs.size,
      color: specs.color,
      typeSpeed: specs.speed,
      typeDodge: specs.dodge,
      alive: true,
      resolved: false,
      destroyed: false,
      phase: i * 1.7,
      speed: 48 + level * 7
    });
  }

  menu.style.display = "none";
  end.style.display = "none";
}

function finish(success) {
  if (!playing) return;
  playing = false;
  firing = false;
  end.style.display = "grid";
  document.getElementById("endTitle").textContent =
    success ? `LEVEL ${level} HOTOV` : "ZÁKLADNA PADLA";
  document.getElementById("endText").textContent =
    success
      ? "Všechny bombardéry byly sestřelené. Další útok má o jeden cíl více."
      : "Čas vypršel nebo základna utrpěla kritickou škodu.";
  const button = document.getElementById("again");
  button.textContent = success ? "DALŠÍ ÚTOK" : "ZKUSIT ZNOVU";
  resumeLevel = success ? level + 1 : 1;
  button.onclick = () => startLevel(resumeLevel);
  refreshShop();
}

function explode(x, y) {
  for (let i = 0; i < 22; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 190,
      vy: (Math.random() - 0.5) * 190,
      life: 0.6 + Math.random()
    });
  }
}

function fireRadarMissile() {
  if (!playing || missiles <= 0 || missileCooldown > 0) return;

  let target = null;
  let closest = 330;
  for (const bomber of bombers) {
    if (!bomber.alive) continue;
    const distance = Math.hypot(
      bomber.x - mouse.x,
      bomber.y - mouse.y
    );
    if (distance < closest) {
      closest = distance;
      target = bomber;
    }
  }
  if (!target) return;

  missiles--;
  missileCooldown = 0.45;
  const dx = target.x - innerWidth / 2;
  const dy = target.y - (innerHeight - 92);
  const launchLength = Math.hypot(dx, dy) || 1;
  rockets.push({
    x: innerWidth / 2,
    y: innerHeight - 92,
    vx: dx / launchLength * 540,
    vy: dy / launchLength * 540,
    target,
    life: 8
  });
}

function update(dt) {
  if (!playing) return;

  missileCooldown = Math.max(0, missileCooldown - dt);

  for (let i = 0; i < cannonCooldowns.length; i++) {
    cannonCooldowns[i] = Math.max(0, cannonCooldowns[i] - dt);
  }
  if (firing) {
    const cannonY = innerHeight - 92;
    const cannonCount = cannonSlots.length;
    const spacing = 90;
    const firstX = innerWidth / 2 - (cannonCount - 1) * spacing / 2;
    for (let i = 0; i < cannonCount; i++) {
      const cannon = CANNONS[cannonSlots[i]];
      if (cannonCooldowns[i] > 0) continue;
      cannonCooldowns[i] = Math.max(
        0.018,
        cannon.interval * Math.pow(0.82, upgrades.firerate)
      );
      const cannonX = firstX + i * spacing;
      const dx = mouse.x - cannonX;
      const dy = mouse.y - cannonY;
      const length = Math.hypot(dx, dy) || 1;
      bullets.push({
        x: cannonX,
        y: cannonY,
        vx: dx / length * cannon.speed,
        vy: dy / length * cannon.speed,
        life: 1.8,
        damage: cannon.damage + upgrades.damage,
        color: cannon.color,
        size: cannon.size
      });
    }
  }

  for (const bullet of bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;

    for (const bomber of bombers) {
      if (!bomber.alive) continue;
      if (Math.hypot(bullet.x - bomber.x, bullet.y - bomber.y) < 34 * bomber.size) {
        bullet.life = 0;
        bomber.hp -= bullet.damage || 1;
        if (bomber.hp <= 0) {
          bomber.alive = false;
          bomber.resolved = true;
          bomber.destroyed = true;
          coins += Math.round(100 * DIFFICULTIES[difficulty].coin);
          saveProgress();
          explode(bomber.x, bomber.y);
        }
      }
    }
  }
  bullets = bullets.filter(bullet =>
    bullet.life > 0 &&
    bullet.x > -50 && bullet.x < innerWidth + 50 &&
    bullet.y > -50 && bullet.y < innerHeight + 50
  );

  for (const rocket of rockets) {
    rocket.life -= dt;
    if (rocket.target && rocket.target.alive) {
      const leadTime = 0.45;
      const predictedX = rocket.target.x +
        (rocket.target.vx || 0) * leadTime;
      const predictedY = rocket.target.y +
        (rocket.target.vy || 0) * leadTime;
      const dx = predictedX - rocket.x;
      const dy = predictedY - rocket.y;
      const length = Math.hypot(dx, dy) || 1;
      const desiredX = dx / length * 760;
      const desiredY = dy / length * 760;
      rocket.vx += (desiredX - rocket.vx) * Math.min(1, dt * 5);
      rocket.vy += (desiredY - rocket.vy) * Math.min(1, dt * 5);

      if (length < 54 * rocket.target.size) {
        rocket.life = 0;
        const damage = rocket.target.type === "heavy"
          ? 6
          : rocket.target.type === "light" ? 3 : 4;
        rocket.target.hp -= damage;
        explode(rocket.target.x, rocket.target.y);
        if (rocket.target.hp <= 0) {
          rocket.target.alive = false;
          rocket.target.resolved = true;
          rocket.target.destroyed = true;
          coins += 100;
          saveProgress();
        }
      }
    }
    rocket.x += rocket.vx * dt;
    rocket.y += rocket.vy * dt;
  }
  rockets = rockets.filter(rocket =>
    rocket.life > 0 &&
    rocket.x > -80 && rocket.x < innerWidth + 80 &&
    rocket.y > -80 && rocket.y < innerHeight + 80
  );

  for (const bomber of bombers) {
    if (!bomber.alive) continue;
    bomber.phase += dt;

    const toMouseX = bomber.x - mouse.x;
    const toMouseY = bomber.y - mouse.y;
    const mouseDistance = Math.hypot(toMouseX, toMouseY);
    const baseDodge = mouseDistance < 230 ? 220 + level * 10 : 45 + level * 5;
    const dodge = baseDodge * bomber.typeDodge;

    const vx =
      Math.sin(bomber.phase * (1.35 + level * 0.035)) *
      bomber.speed * bomber.typeSpeed * DIFFICULTIES[difficulty].speed +
      (toMouseX / (mouseDistance || 1)) * dodge * DIFFICULTIES[difficulty].speed;
    const vy =
      (70 + level * 10 + Math.sin(bomber.phase * 1.15) * 30) *
      bomber.typeSpeed * DIFFICULTIES[difficulty].speed;
    bomber.vx = vx;
    bomber.vy = vy;
    bomber.x += vx * dt;
    bomber.y += vy * dt;

    bomber.x = Math.max(45, Math.min(innerWidth - 45, bomber.x));
    bomber.y = Math.max(55, bomber.y);

    if (bomber.y > innerHeight - 150) {
      bomber.alive = false;
      bomber.resolved = true;
      bomber.destroyed = false;
      explode(bomber.x, bomber.y);
      const impactDamage = bomber.type === "heavy"
        ? 15
        : bomber.type === "light" ? 5 : 10;
      baseHealth = Math.max(
        0,
        baseHealth - Math.round(
          impactDamage * DIFFICULTIES[difficulty].damage
        )
      );
    }
  }

  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy -= 40 * dt;
    particle.life -= dt;
  }
  particles = particles.filter(particle => particle.life > 0);

  if (bombers.every(bomber => bomber.resolved)) {
    finish(bombers.every(bomber => bomber.destroyed));
  }
  if (
    (performance.now() - startTime) / 1000 >=
    DIFFICULTIES[difficulty].time
  ) finish(false);
  if (baseHealth <= 0) finish(false);
}

function draw() {
  const w = innerWidth;
  const h = innerHeight;
  const horizon = h * 0.48;

  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#6ea7c5");
  sky.addColorStop(1, "#d9d7c2");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);

  ctx.fillStyle = "#68704f";
  ctx.fillRect(0, horizon, w, h - horizon);

  ctx.strokeStyle = "rgba(220,225,190,.35)";
  for (let i = 1; i < 16; i++) {
    const y = horizon + i * i * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  drawBase(w, h);

  for (const bomber of bombers) {
    if (!bomber.alive) continue;
    drawBomber(bomber);
  }

  ctx.fillStyle = "#ffe6a0";
  for (const bullet of bullets) {
    ctx.fillStyle = bullet.color;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.size || 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#ffffff";
  for (const rocket of rockets) {
    ctx.beginPath();
    ctx.arc(rocket.x, rocket.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(102,186,255,.75)";
    ctx.lineWidth = 2;
    ctx.fillStyle = "#66baff";
    ctx.beginPath();
    ctx.arc(rocket.x, rocket.y, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
  }

  for (const particle of particles) {
    ctx.fillStyle = particle.life > 0.7 ? "#ffb44a" : "#ff5a38";
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCannon(w, h);
  drawCrosshair();

  if (playing) drawHud();
}

function drawBase(w, h) {
  ctx.fillStyle = "#4a5351";
  ctx.fillRect(w / 2 - 150, h - 118, 300, 76);
  ctx.fillStyle = "#b1ad83";
  ctx.fillRect(w / 2 - 135, h - 110, 270, 20);
  ctx.fillStyle = "#626d68";
  ctx.fillRect(w / 2 - 105, h - 145, 210, 36);
}

function drawCannon(w, h) {
  const baseY = h - 92;
  const cannonCount = 1 + upgrades.cannons;
  const spacing = 90;
  const firstX = w / 2 - (cannonCount - 1) * spacing / 2;

  for (let i = 0; i < cannonCount; i++) {
    const baseX = firstX + i * spacing;
    const dx = mouse.x - baseX;
    const dy = mouse.y - baseY;
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.rotate(angle);
    ctx.fillStyle = CANNONS[cannonSlots[i]].color;
    ctx.fillRect(-10, -9, 92, 18);
    ctx.fillStyle = "#8a999d";
    ctx.fillRect(55, -6, 38, 12);
    ctx.restore();

    ctx.fillStyle = "#3f4a4d";
    ctx.beginPath();
    ctx.arc(baseX, baseY, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#737f82";
    ctx.beginPath();
    ctx.arc(baseX, baseY, 14, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBomber(bomber) {
  ctx.save();
  ctx.translate(bomber.x, bomber.y);
  ctx.scale(bomber.size, bomber.size);
  ctx.fillStyle = bomber.color;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(18, -5);
  ctx.lineTo(58, 12);
  ctx.lineTo(18, 22);
  ctx.lineTo(0, 42);
  ctx.lineTo(-18, 22);
  ctx.lineTo(-58, 12);
  ctx.lineTo(-18, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "rgba(20,20,20,.7)";
  ctx.fillRect(bomber.x - 28, bomber.y - 52, 56, 5);
  ctx.fillStyle = "#ff7563";
  ctx.fillRect(
    bomber.x - 28,
    bomber.y - 52,
    56 * Math.max(0, bomber.hp) / bomber.maxHp,
    5
  );
}

function drawCrosshair() {
  ctx.strokeStyle = "#d0efff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 24, 0, Math.PI * 2);
  ctx.moveTo(mouse.x - 38, mouse.y);
  ctx.lineTo(mouse.x - 10, mouse.y);
  ctx.moveTo(mouse.x + 10, mouse.y);
  ctx.lineTo(mouse.x + 38, mouse.y);
  ctx.moveTo(mouse.x, mouse.y - 38);
  ctx.lineTo(mouse.x, mouse.y - 10);
  ctx.moveTo(mouse.x, mouse.y + 10);
  ctx.lineTo(mouse.x, mouse.y + 38);
  ctx.stroke();
}

function drawHud() {
  const alive = bombers.filter(bomber => bomber.alive).length;
  const remaining = Math.max(
    0,
    DIFFICULTIES[difficulty].time -
      Math.floor((performance.now() - startTime) / 1000)
  );
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  ctx.fillStyle = "rgba(12,30,38,.85)";
  ctx.fillRect(20, 20, 150, 58);
  ctx.fillStyle = "#a7d8ed";
  ctx.font = "14px sans-serif";
  ctx.fillText("CÍLE", 35, 42);
  ctx.fillStyle = "white";
  ctx.font = "22px sans-serif";
  ctx.fillText(alive, 35, 66);

  ctx.textAlign = "center";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(
    `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
    innerWidth / 2,
    55
  );
  ctx.textAlign = "left";

  ctx.fillStyle = "rgba(12,30,38,.85)";
  ctx.fillRect(innerWidth - 170, 20, 150, 58);
  ctx.fillStyle = "#a7d8ed";
  ctx.font = "14px sans-serif";
  ctx.fillText("ZÁKLADNA", innerWidth - 155, 42);
  ctx.fillStyle = "#9dffc7";
  ctx.font = "22px sans-serif";
  ctx.fillText(`${baseHealth}/${BASE_MAX_HEALTH}`, innerWidth - 155, 66);

  ctx.fillStyle = "#ffd76a";
  ctx.font = "18px sans-serif";
  ctx.fillText(`${coins} COINŮ`, innerWidth - 155, 90);

  ctx.fillStyle = missileCooldown > 0 ? "#89a0a8" : "#66baff";
  ctx.fillText(`RAKETY: ${missiles}`, innerWidth - 155, 114);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.033);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
