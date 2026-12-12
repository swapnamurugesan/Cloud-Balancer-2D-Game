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
  const leftRackX = width * 0.13;
  const rightRackX = width * 0.87;
  const rackWidth = Math.max(34, Math.min(width * 0.14, 72));
  const rackHeight = height * 0.42;
  const rackTop = height * 0.19;
  const leftAccent = "#54dfff";
  const rightAccent = "#a879ff";

  drawLink(hubX, hubY, leftRackX, hubY + height * 0.015, height * 0.29, 0, leftAccent);
  drawLink(hubX, hubY, rightRackX, hubY + height * 0.015, height * 0.29, 7, rightAccent);
  drawLink(hubX, hubY + height * 0.05, width * 0.34, height * 0.8575, height * 0.63, 13, leftAccent);
  drawLink(hubX, hubY + height * 0.05, width * 0.66, height * 0.8575, height * 0.63, 20, rightAccent);

  drawRack(leftRackX, rackTop, rackWidth, rackHeight, leftAccent, 0);
  drawRack(rightRackX, rackTop, rackWidth, rackHeight, rightAccent, 2);

  for (let index = 0; index < 2; index += 1) {
    const serverX = width * (index === 0 ? 0.34 : 0.66);
    const serverWidth = Math.max(28, Math.min(width * 0.09, 54));
    const serverHeight = Math.max(18, height * 0.085);
    const serverTop = height * 0.9 - serverHeight;
    const accent = index === 0 ? leftAccent : rightAccent;
    drawPlatform(serverX, height * 0.9, serverWidth * 1.6, accent);
    canvasContext.fillStyle = "rgba(13, 29, 54, 0.96)";
    canvasContext.strokeStyle = "rgba(114, 169, 227, 0.48)";
    canvasContext.fillRect(serverX - serverWidth / 2, serverTop, serverWidth, serverHeight);
    canvasContext.strokeRect(serverX - serverWidth / 2 + 0.5, serverTop + 0.5, serverWidth - 1, serverHeight - 1);
    canvasContext.fillStyle = accent;
    canvasContext.shadowColor = accent;
    canvasContext.shadowBlur = 7;
    canvasContext.fillRect(serverX - serverWidth * 0.32, serverTop + serverHeight * 0.35, serverWidth * 0.64, 1.5);
    canvasContext.shadowBlur = 0;
  }

  const radius = Math.min(width * 0.12, height * 0.18, 82);
  canvasContext.strokeStyle = "rgba(104, 195, 255, 0.42)";
  canvasContext.shadowColor = leftAccent;
  canvasContext.shadowBlur = 12;
  canvasContext.beginPath();
  canvasContext.arc(hubX, hubY, radius, 0, Math.PI * 2);
  canvasContext.stroke();
  canvasContext.shadowBlur = 0;
  canvasContext.strokeStyle = "rgba(177, 108, 255, 0.35)";
  canvasContext.beginPath();
  canvasContext.arc(hubX, hubY, radius * 0.7, 0, Math.PI * 2);
  canvasContext.stroke();

  for (const [nodeX, nodeY, accent] of [
    [leftRackX + rackWidth / 2, hubY + height * 0.015, leftAccent],
    [rightRackX - rackWidth / 2, hubY + height * 0.015, rightAccent],
  ]) {
    canvasContext.fillStyle = accent;
    canvasContext.shadowColor = accent;
    canvasContext.shadowBlur = 9;
    canvasContext.beginPath();
    canvasContext.arc(nodeX, nodeY, 2.2, 0, Math.PI * 2);
    canvasContext.fill();
    canvasContext.shadowBlur = 0;
  }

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
  canvasContext.fillText("AWAITING WORKLOAD STREAM", hubX, hubY + radius + 27);
  canvasContext.fillStyle = "#647492";
  canvasContext.font = '9px "DM Mono", monospace';
  canvasContext.fillText("GAMEPLAY MODULE STANDING BY", hubX, hubY + radius + 44);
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
    "Game screen opened. Gameplay module is standing by; no gameplay is active.";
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
