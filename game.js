const startButton = document.querySelector("#start-button");
const liveMessage = document.querySelector("#live-message");
const shell = document.querySelector(".shell");
const gameScreen = document.querySelector("#game-screen");
const gameTitle = document.querySelector("#game-screen-title");
const restartButton = document.querySelector("#restart-button");
const gameCanvas = document.querySelector("#game-canvas");
const canvasContext = gameCanvas.getContext("2d");

function drawPlayfield() {
  const bounds = gameCanvas.getBoundingClientRect();
  if (!canvasContext || bounds.width === 0 || bounds.height === 0) {
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const width = bounds.width;
  const height = bounds.height;
  gameCanvas.width = Math.round(width * pixelRatio);
  gameCanvas.height = Math.round(height * pixelRatio);
  canvasContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const background = canvasContext.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#0b1429");
  background.addColorStop(1, "#100f26");
  canvasContext.fillStyle = background;
  canvasContext.fillRect(0, 0, width, height);

  canvasContext.strokeStyle = "rgba(112, 145, 207, 0.09)";
  canvasContext.lineWidth = 1;
  for (let x = 0.5; x < width; x += 36) {
    canvasContext.beginPath();
    canvasContext.moveTo(x, 0);
    canvasContext.lineTo(x, height);
    canvasContext.stroke();
  }
  for (let y = 0.5; y < height; y += 36) {
    canvasContext.beginPath();
    canvasContext.moveTo(0, y);
    canvasContext.lineTo(width, y);
    canvasContext.stroke();
  }

  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width * 0.2, height * 0.3, 118);

  canvasContext.strokeStyle = "rgba(104, 151, 255, 0.2)";
  canvasContext.beginPath();
  canvasContext.arc(centerX, centerY, radius, 0, Math.PI * 2);
  canvasContext.stroke();

  canvasContext.strokeStyle = "rgba(177, 108, 255, 0.17)";
  canvasContext.beginPath();
  canvasContext.arc(centerX, centerY, radius * 0.7, 0, Math.PI * 2);
  canvasContext.stroke();

  canvasContext.fillStyle = "#69e6ff";
  canvasContext.shadowColor = "#69e6ff";
  canvasContext.shadowBlur = 12;
  canvasContext.beginPath();
  canvasContext.arc(centerX, centerY, 2, 0, Math.PI * 2);
  canvasContext.fill();
  canvasContext.shadowBlur = 0;

  canvasContext.textAlign = "center";
  canvasContext.fillStyle = "#b8c8e5";
  canvasContext.font = '500 10px "DM Mono", monospace';
  canvasContext.fillText("AWAITING WORKLOAD STREAM", centerX, centerY + radius + 28);
  canvasContext.fillStyle = "#647492";
  canvasContext.font = '9px "DM Mono", monospace';
  canvasContext.fillText("GAMEPLAY MODULE STANDING BY", centerX, centerY + radius + 46);
}

startButton.addEventListener("click", () => {
  gameScreen.hidden = false;
  shell.classList.add("is-playing");
  drawPlayfield();
  gameTitle.focus();
  liveMessage.textContent =
    "Game screen opened. Gameplay module is standing by; no gameplay is active.";
});

restartButton.addEventListener("click", () => {
  gameScreen.hidden = true;
  shell.classList.remove("is-playing");
  startButton.focus();
  liveMessage.textContent = "Returned to the Cloud Balancer start screen.";
});

window.addEventListener("resize", drawPlayfield);
