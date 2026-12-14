const startButton = document.querySelector("#start-button");
const liveMessage = document.querySelector("#live-message");
const shell = document.querySelector(".shell");
const gameScreen = document.querySelector("#game-screen");
const gameTitle = document.querySelector("#game-screen-title");
const restartButton = document.querySelector("#restart-button");
const gameCanvas = document.querySelector("#game-canvas");
const canvasContext = gameCanvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const particles = Array.from({ length: 28 }, (_, index) => ({
  x: ((index * 73 + 19) % 101) / 101,
  y: ((index * 47 + 11) % 97) / 97,
  size: 0.7 + (index % 3) * 0.35,
  speed: 0.5 + (index % 5) * 0.18,
  phase: index * 1.7,
}));
let animationFrameId = null;
let hoveredServer = -1;
let selectedServer = -1;
const serverStructures = [
  { id: "01", name: "EDGE", load: 38, accent: "#54dfff" },
  { id: "02", name: "CORE", load: 62, accent: "#7f91ff" },
  { id: "03", name: "BACKUP", load: 24, accent: "#b16cff" },
];
let serverHitAreas = [];

function drawPlayfield(time = 0) {
  const bounds = gameCanvas.getBoundingClientRect();
  if (!canvasContext || bounds.width === 0 || bounds.height === 0) {
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const width = bounds.width;
  const height = bounds.height;
  const bitmapWidth = Math.round(width * pixelRatio);
  const bitmapHeight = Math.round(height * pixelRatio);
  if (gameCanvas.width !== bitmapWidth || gameCanvas.height !== bitmapHeight) {
    gameCanvas.width = bitmapWidth;
    gameCanvas.height = bitmapHeight;
  }
  canvasContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const background = canvasContext.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#081426");
  background.addColorStop(0.52, "#0b1630");
  background.addColorStop(1, "#11112b");
  canvasContext.fillStyle = background;
  canvasContext.fillRect(0, 0, width, height);

  const glow = canvasContext.createRadialGradient(
    width * 0.5,
    height * 0.43,
    0,
    width * 0.5,
    height * 0.43,
    Math.max(width, height) * 0.58,
  );
  glow.addColorStop(0, "rgba(37, 91, 166, 0.2)");
  glow.addColorStop(1, "rgba(7, 13, 30, 0)");
  canvasContext.fillStyle = glow;
  canvasContext.fillRect(0, 0, width, height);

  const horizon = height * 0.72;
  canvasContext.fillStyle = "rgba(5, 11, 25, 0.24)";
  canvasContext.fillRect(0, 0, width, horizon);
  canvasContext.strokeStyle = "rgba(112, 160, 224, 0.11)";
  canvasContext.lineWidth = 1;
  for (let x = 0.5; x < width; x += 36) {
    canvasContext.beginPath();
    canvasContext.moveTo(x, 0);
    canvasContext.lineTo(x, horizon);
    canvasContext.stroke();
  }
  for (let y = 0.5; y < height; y += 36) {
    if (y > horizon) {
      continue;
    }
    canvasContext.beginPath();
    canvasContext.moveTo(0, y);
    canvasContext.lineTo(width, y);
    canvasContext.stroke();
  }

  canvasContext.strokeStyle = "rgba(114, 157, 221, 0.12)";
  for (let x = width * 0.12; x < width; x += width * 0.19) {
    canvasContext.beginPath();
    canvasContext.moveTo(x, 0);
    canvasContext.lineTo(x, horizon);
    canvasContext.stroke();
  }
  canvasContext.beginPath();
  canvasContext.moveTo(0, height * 0.13);
  canvasContext.lineTo(width, height * 0.13);
  canvasContext.moveTo(0, height * 0.22);
  canvasContext.lineTo(width, height * 0.22);
  canvasContext.stroke();

  const floor = canvasContext.createLinearGradient(0, horizon, 0, height);
  floor.addColorStop(0, "rgba(15, 37, 70, 0.46)");
  floor.addColorStop(1, "rgba(5, 10, 25, 0.9)");
  canvasContext.fillStyle = floor;
  canvasContext.beginPath();
  canvasContext.moveTo(0, horizon);
  canvasContext.lineTo(width, horizon);
  canvasContext.lineTo(width, height);
  canvasContext.lineTo(0, height);
  canvasContext.closePath();
  canvasContext.fill();

  canvasContext.strokeStyle = "rgba(86, 145, 214, 0.16)";
  for (let index = -6; index <= 6; index += 1) {
    canvasContext.beginPath();
    canvasContext.moveTo(width * 0.5 + index * 2, horizon);
    canvasContext.lineTo((width * (index + 6)) / 12, height);
    canvasContext.stroke();
  }
  for (let index = 1; index <= 5; index += 1) {
    const progress = index / 5;
    const y = horizon + (height - horizon) * progress * progress;
    canvasContext.beginPath();
    canvasContext.moveTo(0, y);
    canvasContext.lineTo(width, y);
    canvasContext.stroke();
  }

  function drawPlatform(centerX, top, platformWidth, accent) {
    const depth = Math.max(5, height * 0.025);
    const halfWidth = platformWidth / 2;
    canvasContext.fillStyle = "rgba(10, 21, 43, 0.92)";
    canvasContext.strokeStyle = accent;
    canvasContext.lineWidth = 1;
    canvasContext.beginPath();
    canvasContext.moveTo(centerX - halfWidth, top);
    canvasContext.lineTo(centerX + halfWidth, top);
    canvasContext.lineTo(centerX + halfWidth + depth, top + depth);
    canvasContext.lineTo(centerX - halfWidth + depth, top + depth);
    canvasContext.closePath();
    canvasContext.fill();
    canvasContext.stroke();
    canvasContext.strokeStyle = "rgba(113, 162, 225, 0.2)";
    canvasContext.beginPath();
    canvasContext.moveTo(centerX - halfWidth + depth, top + depth);
    canvasContext.lineTo(centerX + halfWidth + depth, top + depth);
    canvasContext.stroke();
  }

  function drawRack(centerX, top, rackWidth, rackHeight, accent, phase) {
    const left = centerX - rackWidth / 2;
    const baseY = top + rackHeight;
    const casing = canvasContext.createLinearGradient(left, top, left + rackWidth, baseY);
    casing.addColorStop(0, "rgba(17, 35, 62, 0.98)");
    casing.addColorStop(0.5, "rgba(9, 20, 39, 0.98)");
    casing.addColorStop(1, "rgba(20, 22, 48, 0.98)");
    canvasContext.fillStyle = casing;
    canvasContext.strokeStyle = "rgba(111, 157, 218, 0.48)";
    canvasContext.lineWidth = 1;
    canvasContext.fillRect(left, top, rackWidth, rackHeight);
    canvasContext.strokeRect(left + 0.5, top + 0.5, rackWidth - 1, rackHeight - 1);

    canvasContext.fillStyle = accent;
    canvasContext.shadowColor = accent;
    canvasContext.shadowBlur = 9;
    canvasContext.fillRect(left + 3, top + 3, rackWidth - 6, 2);
    canvasContext.shadowBlur = 0;

    const inset = Math.max(4, rackWidth * 0.12);
    const slotGap = Math.max(3, rackHeight * 0.035);
    const slotHeight = (rackHeight * 0.78 - slotGap * 2) / 3;
    for (let slot = 0; slot < 3; slot += 1) {
      const slotTop = top + rackHeight * 0.12 + slot * (slotHeight + slotGap);
      canvasContext.fillStyle = "rgba(3, 10, 24, 0.82)";
      canvasContext.fillRect(left + inset, slotTop, rackWidth - inset * 2, slotHeight);
      canvasContext.strokeStyle = "rgba(116, 156, 210, 0.24)";
      canvasContext.strokeRect(left + inset + 0.5, slotTop + 0.5, rackWidth - inset * 2 - 1, slotHeight - 1);

      canvasContext.fillStyle = "rgba(100, 146, 207, 0.32)";
      const ventY = slotTop + slotHeight * 0.35;
      for (let vent = 0; vent < 3; vent += 1) {
        canvasContext.fillRect(left + inset + 4 + vent * 4, ventY, 2, Math.max(2, slotHeight * 0.3));
      }

      const led = 0.5 + Math.sin(time * 0.002 + phase + slot) * 0.22;
      canvasContext.fillStyle = `rgba(99, 231, 255, ${led})`;
      canvasContext.shadowColor = accent;
      canvasContext.shadowBlur = 5;
      canvasContext.beginPath();
      canvasContext.arc(left + rackWidth - inset - 5, slotTop + slotHeight / 2, 1.5, 0, Math.PI * 2);
      canvasContext.fill();
      canvasContext.shadowBlur = 0;
    }
    drawPlatform(centerX, baseY + 2, rackWidth * 1.32, accent);
  }

  function drawLink(startX, startY, endX, endY, bendY, phase, accent) {
    function trace() {
      canvasContext.beginPath();
      canvasContext.moveTo(startX, startY);
      canvasContext.quadraticCurveTo((startX + endX) / 2, bendY, endX, endY);
    }

    trace();
    canvasContext.strokeStyle = accent;
    canvasContext.lineWidth = 2;
    canvasContext.shadowColor = accent;
    canvasContext.shadowBlur = 11;
    canvasContext.stroke();
    canvasContext.shadowBlur = 0;

    trace();
    canvasContext.strokeStyle = "rgba(167, 229, 255, 0.78)";
    canvasContext.lineWidth = 1;
    canvasContext.setLineDash([3, 13]);
    canvasContext.lineDashOffset = -(time * 0.018 + phase);
    canvasContext.stroke();
    canvasContext.setLineDash([]);
  }

  const hubX = width * 0.5;
  const hubY = height * 0.43;
  const serverPositions = [width * 0.24, width * 0.5, width * 0.76];
  const serverWidth = Math.max(42, Math.min(width * 0.13, 78));
  const serverHeight = height * 0.38;
  const serverTop = height * 0.26;
  serverHitAreas = [];

  serverStructures.forEach((server, index) => {
    const serverX = serverPositions[index];
    const isActive = selectedServer === index;
    const isHovered = hoveredServer === index;
    drawLink(hubX, hubY + height * 0.05, serverX, serverTop + serverHeight * 0.82, height * 0.63, index * 7, server.accent);
  });

  serverStructures.forEach((server, index) => {
    const serverX = serverPositions[index];
    const left = serverX - serverWidth / 2;
    const right = serverX + serverWidth / 2;
    const isActive = selectedServer === index;
    const isHovered = hoveredServer === index;

    serverHitAreas[index] = {
      left: left - 8,
      right: right + 8,
      top: serverTop - 12,
      bottom: serverTop + serverHeight + 44,
    };

    canvasContext.save();
    canvasContext.shadowColor = isActive || isHovered ? server.accent : "rgba(0, 0, 0, 0)";
    canvasContext.shadowBlur = isActive || isHovered ? 18 : 0;

    const casing = canvasContext.createLinearGradient(left, serverTop, right, serverTop + serverHeight);
    casing.addColorStop(0, "rgba(19, 38, 68, 0.98)");
    casing.addColorStop(0.52, "rgba(9, 20, 39, 0.98)");
    casing.addColorStop(1, "rgba(21, 22, 50, 0.98)");
    canvasContext.fillStyle = casing;
    canvasContext.strokeStyle = isActive || isHovered ? server.accent : "rgba(111, 157, 218, 0.48)";
    canvasContext.lineWidth = isActive ? 2 : 1;
    canvasContext.fillRect(left, serverTop, serverWidth, serverHeight);
    canvasContext.strokeRect(left + 0.5, serverTop + 0.5, serverWidth - 1, serverHeight - 1);
    canvasContext.fillStyle = server.accent;
    canvasContext.fillRect(left + 5, serverTop + 5, serverWidth - 10, 2);
    canvasContext.shadowBlur = 0;

    const slotCount = 4;
    const slotGap = Math.max(4, serverHeight * 0.035);
    const slotHeight = (serverHeight * 0.78 - slotGap * 3) / slotCount;
    for (let slot = 0; slot < slotCount; slot += 1) {
      const slotTop = serverTop + serverHeight * 0.12 + slot * (slotHeight + slotGap);
      canvasContext.fillStyle = "rgba(3, 10, 24, 0.84)";
      canvasContext.fillRect(left + 10, slotTop, serverWidth - 20, slotHeight);
      canvasContext.strokeStyle = "rgba(116, 156, 210, 0.24)";
      canvasContext.strokeRect(left + 10.5, slotTop + 0.5, serverWidth - 21, slotHeight - 1);
      canvasContext.fillStyle = "rgba(100, 146, 207, 0.38)";
      for (let vent = 0; vent < 3; vent += 1) {
        canvasContext.fillRect(left + 16 + vent * 4, slotTop + slotHeight * 0.42, 2, slotHeight * 0.28);
      }
      const led = 0.5 + Math.sin(time * 0.002 + index * 1.4 + slot) * 0.22;
      canvasContext.fillStyle = `rgba(99, 231, 255, ${led})`;
      canvasContext.shadowColor = server.accent;
      canvasContext.shadowBlur = 5;
      canvasContext.beginPath();
      canvasContext.arc(right - 15, slotTop + slotHeight / 2, 1.5, 0, Math.PI * 2);
      canvasContext.fill();
      canvasContext.shadowBlur = 0;
    }

    canvasContext.fillStyle = "rgba(14, 25, 48, 0.96)";
    canvasContext.strokeStyle = "rgba(113, 162, 225, 0.24)";
    canvasContext.beginPath();
    canvasContext.moveTo(left - 8, serverTop + serverHeight + 2);
    canvasContext.lineTo(right + 8, serverTop + serverHeight + 2);
    canvasContext.lineTo(right + 14, serverTop + serverHeight + 9);
    canvasContext.lineTo(left - 14, serverTop + serverHeight + 9);
    canvasContext.closePath();
    canvasContext.fill();
    canvasContext.stroke();

    canvasContext.textAlign = "center";
    canvasContext.fillStyle = "#aebed9";
    canvasContext.font = '500 9px "DM Mono", monospace';
    canvasContext.fillText(`SERVER ${server.id}`, serverX, serverTop + serverHeight + 22);
    canvasContext.fillStyle = server.accent;
    canvasContext.font = '700 9px "DM Mono", monospace';
    canvasContext.fillText(`${server.load}%  ${server.name}`, serverX, serverTop + serverHeight + 34);

    canvasContext.fillStyle = "rgba(4, 10, 24, 0.92)";
    canvasContext.fillRect(left - 2, serverTop + serverHeight + 38, serverWidth + 4, 4);
    canvasContext.fillStyle = server.accent;
    canvasContext.shadowColor = server.accent;
    canvasContext.shadowBlur = 5;
    canvasContext.fillRect(left - 2, serverTop + serverHeight + 38, (serverWidth + 4) * (server.load / 100), 4);
    canvasContext.restore();
  });

  const radius = Math.min(width * 0.12, height * 0.18, 82);
  canvasContext.strokeStyle = "rgba(104, 195, 255, 0.42)";
  canvasContext.shadowColor = "#54dfff";
  canvasContext.shadowBlur = 12;
  canvasContext.beginPath();
  canvasContext.arc(hubX, hubY, radius, 0, Math.PI * 2);
  canvasContext.stroke();
  canvasContext.shadowBlur = 0;
  canvasContext.strokeStyle = "rgba(177, 108, 255, 0.35)";
  canvasContext.beginPath();
  canvasContext.arc(hubX, hubY, radius * 0.7, 0, Math.PI * 2);
  canvasContext.stroke();

  serverStructures.forEach((server, index) => {
    const nodeX = serverPositions[index];
    const nodeY = serverTop + serverHeight * 0.82;
    canvasContext.fillStyle = server.accent;
    canvasContext.shadowColor = server.accent;
    canvasContext.shadowBlur = 9;
    canvasContext.beginPath();
    canvasContext.arc(nodeX, nodeY, 2.2, 0, Math.PI * 2);
    canvasContext.fill();
    canvasContext.shadowBlur = 0;
  });

  canvasContext.fillStyle = "#69e6ff";
  canvasContext.shadowColor = "#69e6ff";
  canvasContext.shadowBlur = 14;
  canvasContext.beginPath();
  canvasContext.arc(hubX, hubY, 3, 0, Math.PI * 2);
  canvasContext.fill();
  canvasContext.shadowBlur = 0;

  for (const particle of particles) {
    const drift = (time * 0.000012 * particle.speed) % 1;
    const particleX = ((particle.x + Math.sin(time * 0.0004 + particle.phase) * 0.012) % 1) * width;
    const particleY = ((particle.y + drift) % 1) * height;
    const alpha = 0.18 + (Math.sin(time * 0.001 + particle.phase) + 1) * 0.18;
    canvasContext.fillStyle = `rgba(133, 220, 255, ${alpha})`;
    canvasContext.beginPath();
    canvasContext.arc(particleX, particleY, particle.size, 0, Math.PI * 2);
    canvasContext.fill();
  }

  canvasContext.textAlign = "center";
  canvasContext.shadowColor = "rgba(5, 11, 25, 0.95)";
  canvasContext.shadowBlur = 8;
  canvasContext.fillStyle = "#b8c8e5";
  canvasContext.font = '500 10px "DM Mono", monospace';
  canvasContext.fillText("THREE-SERVER CLUSTER ACTIVE", hubX, hubY - radius - 16);
  canvasContext.fillStyle = "#647492";
  canvasContext.font = '9px "DM Mono", monospace';
  canvasContext.fillText("SELECT A SERVER TO INSPECT", hubX, hubY - radius - 3);
  canvasContext.shadowBlur = 0;
}

function animatePlayfield(time) {
  drawPlayfield(time);
  if (!gameScreen.hidden && !reducedMotion.matches) {
    animationFrameId = window.requestAnimationFrame(animatePlayfield);
  } else {
    animationFrameId = null;
  }
}

function stopPlayfieldAnimation() {
  if (animationFrameId !== null) {
    window.cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

startButton.addEventListener("click", () => {
  gameScreen.hidden = false;
  shell.classList.add("is-playing");
  drawPlayfield(0);
  if (!reducedMotion.matches && animationFrameId === null) {
    animationFrameId = window.requestAnimationFrame(animatePlayfield);
  }
  gameTitle.focus();
  liveMessage.textContent =
    "Game screen opened. Three server structures are online and ready for inspection.";
});

restartButton.addEventListener("click", () => {
  stopPlayfieldAnimation();
  gameScreen.hidden = true;
  shell.classList.remove("is-playing");
  startButton.focus();
  liveMessage.textContent = "Returned to the Cloud Balancer start screen.";
});

window.addEventListener("resize", () => {
  if (!gameScreen.hidden) {
    drawPlayfield(performance.now());
  }
});

function getCanvasPoint(event) {
  const bounds = gameCanvas.getBoundingClientRect();
  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
  };
}

gameCanvas.addEventListener("mousemove", (event) => {
  const point = getCanvasPoint(event);
  const nextHovered = serverHitAreas.findIndex(
    (area) =>
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );
  if (nextHovered !== hoveredServer) {
    hoveredServer = nextHovered;
    gameCanvas.style.cursor = nextHovered === -1 ? "default" : "pointer";
    drawPlayfield(performance.now());
  }
});

gameCanvas.addEventListener("mouseleave", () => {
  if (hoveredServer !== -1) {
    hoveredServer = -1;
    gameCanvas.style.cursor = "default";
    drawPlayfield(performance.now());
  }
});

gameCanvas.addEventListener("click", (event) => {
  const point = getCanvasPoint(event);
  const index = serverHitAreas.findIndex(
    (area) =>
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );
  if (index === -1) {
    return;
  }
  selectedServer = index;
  const server = serverStructures[index];
  liveMessage.textContent = `Server ${server.id}, ${server.name}, selected. Current load ${server.load} percent.`;
  drawPlayfield(performance.now());
});
