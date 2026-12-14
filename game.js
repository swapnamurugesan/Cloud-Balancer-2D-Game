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
let hoveredWorkload = -1;
let selectedWorkload = -1;
let score = 0;
let elapsedSeconds = 0;
let timerIntervalId = null;
let levelFinished = false;
let collisionFlashIndex = -1;
let collisionFlashUntil = 0;
const serverStructures = [
  { id: "01", name: "EDGE", load: 38, capacity: 100, accent: "#54dfff", overloaded: false, warningUntil: 0 },
  { id: "02", name: "CORE", load: 62, capacity: 100, accent: "#7f91ff", overloaded: false, warningUntil: 0 },
  { id: "03", name: "BACKUP", load: 24, capacity: 100, accent: "#b16cff", overloaded: false, warningUntil: 0 },
];
const workloads = [
  { value: "128 KB", units: 8, accent: "#66eaff", shape: "hex", size: 16, destination: 0, phase: 0, assigned: false, assignmentStart: 0 },
  { value: "4.8 MB", units: 14, accent: "#7f91ff", shape: "box", size: 20, destination: 1, phase: 1.4, assigned: false, assignmentStart: 0 },
  { value: "256 KB", units: 10, accent: "#b16cff", shape: "diamond", size: 13, destination: 2, phase: 2.8, assigned: false, assignmentStart: 0 },
  { value: "12 MB", units: 18, accent: "#57e6bf", shape: "ring", size: 15, destination: 0, phase: 4.1, assigned: false, assignmentStart: 0 },
  { value: "640 KB", units: 12, accent: "#ff91d7", shape: "stack", size: 17, destination: 2, phase: 5.4, assigned: false, assignmentStart: 0 },
];
let serverHitAreas = [];
let workloadHitAreas = [];
let serverCollisionAreas = [];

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

  function drawWorkloadPackets(time, hubX, hubY, radius, serverPositions, serverTop, serverHeight, isCompactCanvas) {
    canvasContext.save();
    canvasContext.textAlign = "center";
    canvasContext.fillStyle = "#8192b2";
    canvasContext.font = '500 8px "DM Mono", monospace';
    canvasContext.fillText("INCOMING DATA", hubX, Math.max(9, hubY - radius - 20));

    const targetY = serverTop - (isCompactCanvas ? 20 : 28);
    workloadHitAreas = [];

    workloads.forEach((workload, index) => {
      const destinationX = serverPositions[workload.destination];
      const controlX = hubX + (destinationX - hubX) * 0.5;
      const controlY = isCompactCanvas
        ? hubY + (targetY - hubY) * 0.16
        : hubY + (targetY - hubY) * 0.28;

      canvasContext.save();
      canvasContext.beginPath();
      canvasContext.moveTo(hubX, hubY);
      canvasContext.quadraticCurveTo(controlX, controlY, destinationX, targetY);
      canvasContext.strokeStyle = `${workload.accent}55`;
      canvasContext.lineWidth = isCompactCanvas ? 1 : 1.4;
      canvasContext.setLineDash([3, 8]);
      canvasContext.lineDashOffset = -(time * 0.026 + index * 9);
      canvasContext.shadowColor = workload.accent;
      canvasContext.shadowBlur = 5;
      canvasContext.stroke();
      canvasContext.restore();
      canvasContext.setLineDash([]);
    });

    workloads.forEach((workload, index) => {
      const pulse = 0.5 + Math.sin(time * 0.0022 + workload.phase) * 0.5;
      const destinationX = serverPositions[workload.destination];
      const controlX = hubX + (destinationX - hubX) * 0.5;
      const controlY = isCompactCanvas
        ? hubY + (targetY - hubY) * 0.16
        : hubY + (targetY - hubY) * 0.28;
      let packetX;
      let packetY;
      let packetAlpha;

      if (workload.assigned) {
        const elapsed = Math.max(0, time - workload.assignmentStart);
        const travel = Math.min(elapsed / 900, 1);
        const eased = travel * travel * (3 - 2 * travel);
        const inverse = 1 - eased;
        packetX =
          inverse * inverse * hubX +
          2 * inverse * eased * controlX +
          eased * eased * destinationX;
        packetY =
          inverse * inverse * hubY +
          2 * inverse * eased * controlY +
          eased * eased * targetY;
        packetAlpha = elapsed < 1500 ? 1 : Math.max(0, 1 - (elapsed - 1500) / 500);
      } else {
        const cycle = (time * 0.00008 + index * 0.19 + workload.phase * 0.012) % 1;
        const travel = Math.min(cycle / 0.76, 1);
        const eased = travel * travel * (3 - 2 * travel);
        const inverse = 1 - eased;
        packetX =
          inverse * inverse * hubX +
          2 * inverse * eased * controlX +
          eased * eased * destinationX;
        packetY =
          inverse * inverse * hubY +
          2 * inverse * eased * controlY +
          eased * eased * targetY;
        const arrivalFade = cycle > 0.76 ? Math.max(0, 1 - (cycle - 0.76) / 0.24) : 1;
        const launchFade = cycle < 0.08 ? cycle / 0.08 : 1;
        packetAlpha = arrivalFade * launchFade;
      }
      const packetSize = radius < 40
        ? workload.size * 0.68 + pulse * 0.8
        : workload.size + pulse * 1.5;
      const hitSize = isCompactCanvas ? 18 : Math.max(22, packetSize + 10);
      workloadHitAreas[index] = {
        left: packetX - hitSize,
        right: packetX + hitSize,
        top: packetY - hitSize,
        bottom: packetY + hitSize,
        visible: packetAlpha > 0.12,
      };

      if (workload.assigned) {
        const elapsed = time - workload.assignmentStart;
        if (elapsed >= 900 && elapsed <= 1050) {
          const packetBounds = {
            left: packetX - packetSize,
            right: packetX + packetSize,
            top: packetY - packetSize,
            bottom: packetY + packetSize,
          };
          const collidedServer = serverCollisionAreas.findIndex((area) =>
            rectanglesCollide(packetBounds, area),
          );
          if (collidedServer !== -1) {
            collisionFlashIndex = collidedServer;
            collisionFlashUntil = time + 900;
          }
        }
      }

      canvasContext.save();
      canvasContext.globalAlpha = packetAlpha;
      canvasContext.shadowColor = workload.accent;
      canvasContext.shadowBlur = 9 + pulse * 10;
      canvasContext.fillStyle = workload.accent;
      canvasContext.strokeStyle = workload.accent;
      canvasContext.lineWidth = 1.2;

      if (workload.shape === "hex") {
        canvasContext.beginPath();
        for (let side = 0; side < 6; side += 1) {
          const hexAngle = (Math.PI / 3) * side - Math.PI / 6;
          const x = packetX + Math.cos(hexAngle) * packetSize;
          const y = packetY + Math.sin(hexAngle) * packetSize;
          if (side === 0) canvasContext.moveTo(x, y);
          else canvasContext.lineTo(x, y);
        }
        canvasContext.closePath();
        canvasContext.fill();
      } else if (workload.shape === "diamond") {
        canvasContext.beginPath();
        canvasContext.moveTo(packetX, packetY - packetSize);
        canvasContext.lineTo(packetX + packetSize * 0.82, packetY);
        canvasContext.lineTo(packetX, packetY + packetSize);
        canvasContext.lineTo(packetX - packetSize * 0.82, packetY);
        canvasContext.closePath();
        canvasContext.fill();
      } else if (workload.shape === "ring") {
        canvasContext.beginPath();
        canvasContext.arc(packetX, packetY, packetSize, 0, Math.PI * 2);
        canvasContext.stroke();
        canvasContext.beginPath();
        canvasContext.arc(packetX, packetY, packetSize * 0.42, 0, Math.PI * 2);
        canvasContext.fill();
      } else if (workload.shape === "stack") {
        for (let layer = 0; layer < 3; layer += 1) {
          canvasContext.globalAlpha = 0.5 + layer * 0.18;
          canvasContext.fillRect(
            packetX - packetSize * 0.82,
            packetY - packetSize + layer * packetSize * 0.55,
            packetSize * 1.64,
            packetSize * 0.32,
          );
        }
        canvasContext.globalAlpha = 1;
      } else {
        canvasContext.beginPath();
        canvasContext.roundRect(
          packetX - packetSize,
          packetY - packetSize * 0.72,
          packetSize * 2,
          packetSize * 1.44,
          3,
        );
        canvasContext.fill();
        canvasContext.shadowBlur = 0;
        canvasContext.fillStyle = "rgba(7, 18, 40, 0.82)";
        canvasContext.fillRect(packetX - packetSize * 0.62, packetY - 1, packetSize * 1.24, 2);
      }

      if (selectedWorkload === index || hoveredWorkload === index) {
        const highlightPulse = 0.5 + Math.sin(time * 0.006 + index) * 0.5;
        canvasContext.shadowBlur = 0;
        canvasContext.strokeStyle = selectedWorkload === index
          ? "#ffffff"
          : workload.accent;
        canvasContext.lineWidth = selectedWorkload === index ? 2 : 1.5;
        canvasContext.globalAlpha = selectedWorkload === index ? 1 : 0.55 + highlightPulse * 0.35;
        canvasContext.beginPath();
        canvasContext.arc(packetX, packetY, packetSize + 8 + highlightPulse * 3, 0, Math.PI * 2);
        canvasContext.stroke();
        canvasContext.globalAlpha = packetAlpha;
      }

      canvasContext.shadowBlur = 0;
      canvasContext.fillStyle = "rgba(8, 17, 36, 0.9)";
      canvasContext.beginPath();
      canvasContext.roundRect(packetX - 24, packetY + packetSize + 7, 48, 13, 3);
      canvasContext.fill();
      canvasContext.strokeStyle = `${workload.accent}99`;
      canvasContext.stroke();
      canvasContext.fillStyle = "#dbe9ff";
      canvasContext.font = '700 7px "DM Mono", monospace';
      canvasContext.fillText(workload.value, packetX, packetY + packetSize + 16);
      canvasContext.restore();

      canvasContext.fillStyle = workload.accent;
      canvasContext.globalAlpha = 0.55 + pulse * 0.35;
      canvasContext.beginPath();
      canvasContext.arc(packetX, packetY, 1.2, 0, Math.PI * 2);
      canvasContext.fill();
      canvasContext.globalAlpha = 1;
    });

    canvasContext.restore();
  }

  const isCompactCanvas = width < 620;
  const hubX = width * 0.5;
  const hubY = isCompactCanvas ? height * 0.29 : height * 0.43;
  const serverPositions = isCompactCanvas
    ? [width * 0.18, width * 0.5, width * 0.82]
    : [width * 0.24, width * 0.5, width * 0.76];
  const serverWidth = isCompactCanvas
    ? Math.max(54, Math.min(width * 0.16, 64))
    : Math.max(42, Math.min(width * 0.13, 78));
  const serverHeight = isCompactCanvas ? height * 0.28 : height * 0.38;
  const serverTop = isCompactCanvas ? height * 0.52 : height * 0.26;
  serverHitAreas = [];
  serverCollisionAreas = [];

  serverStructures.forEach((server, index) => {
    const serverX = serverPositions[index];
    const isActive = selectedServer === index;
    const isHovered = hoveredServer === index;
    drawLink(
      hubX,
      hubY + height * (isCompactCanvas ? 0.03 : 0.05),
      serverX,
      serverTop + serverHeight * 0.82,
      height * (isCompactCanvas ? 0.38 : 0.63),
      index * 7,
      server.accent,
    );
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
    serverCollisionAreas[index] = {
      left: left - 14,
      right: right + 14,
      top: serverTop - 10,
      bottom: serverTop + serverHeight + 12,
    };

    canvasContext.save();
    canvasContext.shadowColor = isActive || isHovered ? server.accent : "rgba(0, 0, 0, 0)";
    canvasContext.shadowBlur = isActive || isHovered ? 18 : 0;

    const casing = canvasContext.createLinearGradient(left, serverTop, right, serverTop + serverHeight);
    casing.addColorStop(0, "rgba(19, 38, 68, 0.98)");
    casing.addColorStop(0.52, "rgba(9, 20, 39, 0.98)");
    casing.addColorStop(1, "rgba(21, 22, 50, 0.98)");
    canvasContext.fillStyle = casing;
    canvasContext.strokeStyle =
      server.overloaded ||
      server.load >= 100 ||
      server.warningUntil > performance.now() ||
      (collisionFlashIndex === index && collisionFlashUntil > performance.now())
        ? "#ff5f78"
        : server.load >= 85
          ? "#ffd166"
          : isActive || isHovered
            ? server.accent
            : "rgba(111, 157, 218, 0.48)";
    canvasContext.lineWidth =
      server.overloaded || server.load >= 100 ? 3 : isActive ? 2 : 1;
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
    const loadState =
      server.overloaded || server.load >= 100
        ? "MAX"
        : server.load >= 85
          ? "WARN"
          : "NORMAL";
    const loadColor =
      server.overloaded || server.load >= 100
        ? "#ff5f78"
        : server.load >= 85 || server.warningUntil > performance.now()
          ? "#ffd166"
          : "#57e6bf";
    canvasContext.fillStyle = loadColor;
    canvasContext.font = '700 9px "DM Mono", monospace';
    canvasContext.fillText(`${server.load}%  ${server.name}  ${loadState}`, serverX, serverTop + serverHeight + 34);

    canvasContext.fillStyle = "rgba(4, 10, 24, 0.92)";
    canvasContext.fillRect(left - 2, serverTop + serverHeight + 38, serverWidth + 4, 4);
    canvasContext.fillStyle = loadColor;
    canvasContext.shadowColor = loadColor;
    canvasContext.shadowBlur = 5;
    canvasContext.fillRect(left - 2, serverTop + serverHeight + 38, (serverWidth + 4) * (server.load / 100), 4);
    canvasContext.restore();
  });

  const radius = isCompactCanvas
    ? Math.min(width * 0.09, height * 0.15, 34)
    : Math.min(width * 0.12, height * 0.18, 82);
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
  drawWorkloadPackets(
    time,
    hubX,
    hubY,
    radius,
    serverPositions,
    serverTop,
    serverHeight,
    isCompactCanvas,
  );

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
  if (!isCompactCanvas) {
    canvasContext.shadowColor = "rgba(5, 11, 25, 0.95)";
    canvasContext.shadowBlur = 8;
    canvasContext.fillStyle = "#b8c8e5";
    canvasContext.font = '500 10px "DM Mono", monospace';
    canvasContext.fillText("THREE-SERVER CLUSTER ACTIVE", hubX, hubY - radius - 16);
    canvasContext.fillStyle = "#647492";
    canvasContext.font = '9px "DM Mono", monospace';
    canvasContext.fillText("SELECT A SERVER TO INSPECT", hubX, hubY - radius - 3);
  }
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
  score = 0;
  levelFinished = false;
  serverStructures.forEach((server) => {
    server.bonusAwarded = false;
    server.overloaded = false;
    server.warningUntil = 0;
  });
  serverStructures[0].load = 38;
  serverStructures[1].load = 62;
  serverStructures[2].load = 24;
  collisionFlashIndex = -1;
  collisionFlashUntil = 0;
  workloads.forEach((workload, index) => {
    workload.assigned = false;
    workload.scoreAwarded = false;
    workload.assignmentStart = 0;
    workload.destination = [0, 1, 2, 0, 2][index];
  });
  const sessionStatus = document.querySelector(".game-screen__session");
  if (sessionStatus) {
    sessionStatus.innerHTML = '<i class="tiny-dot"></i> SESSION ACTIVE';
  }
  updateHudScoreAndTimer();
  startLevelTimer();
  drawPlayfield(0);
  if (!reducedMotion.matches && animationFrameId === null) {
    animationFrameId = window.requestAnimationFrame(animatePlayfield);
  }
  updateServerStatus();
  gameTitle.focus();
  liveMessage.textContent =
    "Game screen opened. Three server structures are online. Five workloads are moving smoothly toward available servers.";
});

restartButton.addEventListener("click", () => {
  stopPlayfieldAnimation();
  stopLevelTimer();
  gameScreen.hidden = true;
  shell.classList.remove("is-playing");
  score = 0;
  elapsedSeconds = 0;
  levelFinished = true;
  hoveredWorkload = -1;
  selectedWorkload = -1;
  hoveredServer = -1;
  selectedServer = -1;
  serverStructures[0].load = 38;
  serverStructures[1].load = 62;
  serverStructures[2].load = 24;
  serverStructures.forEach((server) => {
    server.overloaded = false;
    server.warningUntil = 0;
  });
  collisionFlashIndex = -1;
  collisionFlashUntil = 0;
  workloads.forEach((workload, index) => {
    workload.assigned = false;
    workload.scoreAwarded = false;
    workload.assignmentStart = 0;
    workload.destination = [0, 1, 2, 0, 2][index];
  });
  updateSelectionFeedback();
  updateServerStatus();
  updateHudScoreAndTimer();
  const sessionStatus = document.querySelector(".game-screen__session");
  if (sessionStatus) {
    sessionStatus.innerHTML = '<i class="tiny-dot"></i> SESSION READY';
  }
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

function rectanglesCollide(first, second) {
  return (
    first.left <= second.right &&
    first.right >= second.left &&
    first.top <= second.bottom &&
    first.bottom >= second.top
  );
}

function updateSelectionFeedback() {
  const packetStatus = document.querySelector("#packet-status");
  if (!packetStatus) {
    return;
  }
  if (selectedWorkload >= 0) {
    packetStatus.innerHTML =
      `${workloads[selectedWorkload].value} SELECTED · CHOOSE SERVER ` +
      '<i class="playfield__signal"></i>';
  } else if (selectedServer >= 0) {
    packetStatus.innerHTML =
      `SERVER ${serverStructures[selectedServer].id} SELECTED ` +
      '<i class="playfield__signal"></i>';
  } else {
    const remaining = workloads.filter((workload) => !workload.assigned).length;
    packetStatus.innerHTML =
      `${remaining} PACKETS ROUTING <i class="playfield__signal"></i>`;
  }
}

function formatElapsedTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateHudScoreAndTimer() {
  const scoreValue = document.querySelector(
    ".hud__item:nth-child(2) .hud__value",
  );
  const timerValue = document.querySelector(
    ".hud__item:nth-child(3) .hud__value",
  );
  if (scoreValue) {
    scoreValue.textContent = String(score).padStart(6, "0");
  }
  if (timerValue) {
    timerValue.textContent = formatElapsedTime(elapsedSeconds);
  }
}

function startLevelTimer() {
  stopLevelTimer();
  elapsedSeconds = 0;
  levelFinished = false;
  updateHudScoreAndTimer();
  timerIntervalId = window.setInterval(() => {
    if (levelFinished) {
      return;
    }
    elapsedSeconds += 1;
    updateHudScoreAndTimer();
  }, 1000);
}

function stopLevelTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function updateServerStatus() {
  const statusValue = document.querySelector(".hud__item--server .hud__value");
  const topStatus = document.querySelector(".topbar__status strong");
  if (!statusValue) {
    return;
  }
  const overloaded = serverStructures.some(
    (server) =>
      server.load > 100 ||
      server.load >= 100 ||
      server.overloaded ||
      server.warningUntil > performance.now(),
  );
  const warning = serverStructures.some(
    (server) => server.load >= 85 && server.load < 100,
  );
  const label = overloaded ? "CRITICAL" : warning ? "HIGH LOAD" : "STABLE";
  statusValue.innerHTML =
    '<i class="tiny-dot"></i> ' +
    label;
  if (topStatus) {
    topStatus.textContent = overloaded || warning ? "ELEVATED" : "STABLE";
  }
  const dot = statusValue.querySelector(".tiny-dot");
  if (dot) {
    dot.style.background =
      overloaded ? "#ff6b7a" : warning ? "#ffc66b" : "#57e6bf";
  }
}

function getBalancedBonus() {
  const loads = serverStructures.map((server) => server.load);
  const spread = Math.max(...loads) - Math.min(...loads);
  return spread <= 15 ? 250 : 0;
}

function checkLevelOutcome() {
  const remaining = workloads.filter((workload) => !workload.assigned);
  if (remaining.length === 0) {
    levelFinished = true;
    stopLevelTimer();
    const balanceBonus = getBalancedBonus();
    const speedBonus = Math.max(0, 300 - elapsedSeconds * 2);
    const completionBonus = balanceBonus + speedBonus;
    if (completionBonus > 0) {
      score += completionBonus;
    }
    updateHudScoreAndTimer();
    const sessionStatus = document.querySelector(".game-screen__session");
    if (sessionStatus) {
      sessionStatus.innerHTML =
        '<i class="tiny-dot"></i> LEVEL COMPLETE';
    }
    liveMessage.textContent =
      `Level complete. All workloads assigned with ${completionBonus} bonus points.`;
    updateSelectionFeedback();
    return true;
  }

  const canContinue = remaining.some((workload) =>
    serverStructures.some(
      (server) =>
        server.load < server.capacity &&
        server.load + workload.units <= server.capacity,
    ),
  );
  if (!canContinue) {
    levelFinished = true;
    stopLevelTimer();
    updateHudScoreAndTimer();
    const sessionStatus = document.querySelector(".game-screen__session");
    if (sessionStatus) {
      sessionStatus.innerHTML =
        '<i class="tiny-dot"></i> LEVEL FAILED';
    }
    liveMessage.textContent =
      "Level failed. No server has enough remaining capacity. Restart to try again.";
  }
  return false;
}

gameCanvas.addEventListener("pointermove", (event) => {
  const point = getCanvasPoint(event);
  const nextHoveredServer = serverHitAreas.findIndex(
    (area) =>
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );
  const nextHoveredWorkload = workloadHitAreas.findIndex(
    (area) =>
      area &&
      area.visible &&
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );
  if (nextHoveredServer !== hoveredServer || nextHoveredWorkload !== hoveredWorkload) {
    hoveredServer = nextHoveredServer;
    hoveredWorkload = nextHoveredWorkload;
    gameCanvas.style.cursor =
      nextHoveredServer !== -1 || nextHoveredWorkload !== -1 ? "pointer" : "default";
    drawPlayfield(performance.now());
  }
});

gameCanvas.addEventListener("pointerleave", () => {
  if (hoveredServer !== -1 || hoveredWorkload !== -1) {
    hoveredServer = -1;
    hoveredWorkload = -1;
    gameCanvas.style.cursor = "default";
    drawPlayfield(performance.now());
  }
});

gameCanvas.addEventListener("click", (event) => {
  const point = getCanvasPoint(event);
  const serverIndex = serverHitAreas.findIndex(
    (area) =>
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );
  const workloadIndex = workloadHitAreas.findIndex(
    (area) =>
      area &&
      area.visible &&
      point.x >= area.left &&
      point.x <= area.right &&
      point.y >= area.top &&
      point.y <= area.bottom,
  );

  if (serverIndex !== -1) {
    selectedServer = serverIndex;
    const server = serverStructures[serverIndex];
    if (selectedWorkload >= 0) {
      const workload = workloads[selectedWorkload];
      if (workload.assigned) {
        liveMessage.textContent =
          `Assignment error: ${workload.value} is already assigned.`;
        return;
      }
      if (server.load >= server.capacity) {
        server.overloaded = true;
        server.warningUntil = performance.now() + 1800;
        collisionFlashIndex = serverIndex;
        collisionFlashUntil = server.warningUntil;
        liveMessage.textContent =
          `Overload warning: Server ${server.id}, ${server.name} is at 100 percent. Choose another available server.`;
        updateServerStatus();
        updateSelectionFeedback();
        drawPlayfield(performance.now());
        return;
      }
      if (server.load + workload.units > server.capacity) {
        const attemptedLoad = server.load + workload.units;
        server.warningUntil = performance.now() + 1800;
        collisionFlashIndex = serverIndex;
        collisionFlashUntil = server.warningUntil;
        liveMessage.textContent =
          `Overload warning: ${workload.value} would exceed Server ${server.id}, ${server.name} capacity (${attemptedLoad}% needed). Choose another server.`;
        updateServerStatus();
        updateSelectionFeedback();
        drawPlayfield(performance.now());
        return;
      }
      server.load = Math.min(server.capacity, server.load + workload.units);
      workload.destination = serverIndex;
      workload.assigned = true;
      workload.assignmentStart = performance.now();
      server.overloaded = server.load >= 100;
      collisionFlashIndex = serverIndex;
      collisionFlashUntil = performance.now() + (server.overloaded ? 1800 : 700);
      selectedWorkload = -1;
      selectedServer = -1;
      const state =
        server.load >= 100
          ? "MAXIMUM"
          : server.load >= 85
            ? "HIGH LOAD"
            : "NORMAL";
      if (!workload.scoreAwarded) {
        workload.scoreAwarded = true;
        score += 100 + workload.units * 5;
      }
      updateHudScoreAndTimer();
      liveMessage.textContent =
        `Success: ${workload.value} assigned to Server ${server.id}, ${server.name}. Capacity is ${server.load} percent (${state}).`;
      updateServerStatus();
      checkLevelOutcome();
    } else {
      liveMessage.textContent =
        `Server ${server.id}, ${server.name}, selected. Current load ${server.load} percent.`;
    }
    updateSelectionFeedback();
    drawPlayfield(performance.now());
    return;
  }

  if (workloadIndex !== -1) {
    if (workloads[workloadIndex].assigned) {
      liveMessage.textContent =
        `Workload ${workloads[workloadIndex].value} is already assigned. Choose a remaining workload.`;
      return;
    }
    selectedWorkload = workloadIndex;
    selectedServer = -1;
    const workload = workloads[workloadIndex];
    liveMessage.textContent =
      `Workload ${workload.value} selected. Choose Server 01, Server 02, or Server 03.`;
    updateSelectionFeedback();
    drawPlayfield(performance.now());
    return;
  }
});
