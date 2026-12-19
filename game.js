
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const speedDisplay = document.getElementById("speed");
const timerDisplay = document.getElementById("timer");
const lapDisplay = document.getElementById("lap");

// RACE SETTINGS
let raceTime = 0;
let lastFrameTime = 0;
let raceStarted = false;
let raceFinished = false;

let currentLap = 1;
let nextCheckpoint = 1;
let previousCarX = 550;

// CAR SETTINGS
const car = {
    x: 550,
    y: 150,
    width: 40,
    height: 50,
    speed: 0,
    angle: 90,
    acceleration: 0.15,
    maxSpeed: 5,
    friction: 0.97
};

// CHECKPOINT LOCATIONS
const checkpoints = [
    { x: 1080, y: 350, radius: 55 },
    { x: 920, y: 750, radius: 55 },
    { x: 420, y: 630, radius: 55 },
    { x: 120, y: 330, radius: 55 }
];

// KEYBOARD CONTROLS
const keys = {};

window.addEventListener("keydown", function(event) {
    if (event.key.startsWith("Arrow")) {
        event.preventDefault();
    }

    const key = event.key.toLowerCase();
    keys[key] = true;

    if (
        !raceFinished &&
        ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)
    ) {
        raceStarted = true;
    }
});

window.addEventListener("keyup", function(event) {
    keys[event.key.toLowerCase()] = false;
});

// PREVENT STUCK KEYS WHEN CHANGING TABS
window.addEventListener("blur", function() {
    for (const key in keys) {
        keys[key] = false;
    }

    car.speed = 0;
});

// UPDATE CAR MOVEMENT
function updateCar() {

    if (raceFinished) {
        car.speed = 0;
        return;
    }

    // ACCELERATION AND REVERSING
    if (keys["arrowup"] || keys["w"]) {
        car.speed += car.acceleration;
    }

    if (keys["arrowdown"] || keys["s"]) {
        car.speed -= car.acceleration;
    }

    // STEERING
    if (keys["arrowleft"] || keys["a"]) {
        car.angle -= 3;
    }

    if (keys["arrowright"] || keys["d"]) {
        car.angle += 3;
    }

    // MAXIMUM SPEED
    car.speed = Math.max(
        -car.maxSpeed,
        Math.min(car.maxSpeed, car.speed)
    );

    // FRICTION
    car.speed *= car.friction;

    // MOVEMENT
    const radians = car.angle * Math.PI / 180;

    car.x += Math.sin(radians) * car.speed;
    car.y -= Math.cos(radians) * car.speed;

    // ROTATION-AWARE BOUNDARIES
    const halfWidth = (
        Math.abs(Math.cos(radians)) * car.width +
        Math.abs(Math.sin(radians)) * car.height
    ) / 2;

    const halfHeight = (
        Math.abs(Math.sin(radians)) * car.width +
        Math.abs(Math.cos(radians)) * car.height
    ) / 2;

    car.x = Math.max(
        halfWidth,
        Math.min(canvas.width - halfWidth, car.x)
    );

    car.y = Math.max(
        halfHeight,
        Math.min(canvas.height - halfHeight, car.y)
    );

    // CHECKPOINT DETECTION
    const checkpoint = checkpoints[nextCheckpoint - 1];

    if (checkpoint) {
        const distance = Math.hypot(
            car.x - checkpoint.x,
            car.y - checkpoint.y
        );

        if (distance < checkpoint.radius) {
            nextCheckpoint++;
        }
    }

    // FINISH LINE DETECTION
    const crossedFinishLine =
        nextCheckpoint === 5 &&
        previousCarX < 500 &&
        car.x >= 500 &&
        car.y >= 100 &&
        car.y <= 200 &&
        car.speed > 0;

    if (crossedFinishLine) {
        currentLap++;
        nextCheckpoint = 1;

        if (currentLap >= 4) {
            raceFinished = true;
            raceStarted = false;
            car.speed = 0;
            timerDisplay.textContent = "FINISHED!";
            lapDisplay.textContent = "3 / 3";
        } else {
            lapDisplay.textContent = currentLap + " / 3";
        }
    }

    previousCarX = car.x;

    // SPEED DISPLAY
    speedDisplay.textContent =
        Math.round(Math.abs(car.speed) * 40) + " km/h";
}

// DRAW THE CAR
function drawCar() {
    ctx.save();

    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle * Math.PI / 180);

    // BODY
    ctx.fillStyle = "red";
    ctx.fillRect(-15, -25, 30, 50);

    // WHEELS
    ctx.fillStyle = "black";

    ctx.fillRect(-20, -18, 8, 15);
    ctx.fillRect(-20, 3, 8, 15);
    ctx.fillRect(12, -18, 8, 15);
    ctx.fillRect(12, 3, 8, 15);

    // WINDOW
    ctx.fillStyle = "#87CEEB";
    ctx.fillRect(-10, -12, 20, 15);

    ctx.restore();
}

// DRAW THE TRACK
function drawTrack() {

    // GRASS
    ctx.fillStyle = "#287a35";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // GRASS STRIPES
    ctx.fillStyle = "#328c40";

    for (let y = 0; y < 800; y += 80) {
        ctx.fillRect(0, y, 1200, 35);
    }

    // TRACK SHAPE
    function makeTrack() {
        ctx.beginPath();

        ctx.moveTo(150, 150);
        ctx.lineTo(850, 150);

        ctx.bezierCurveTo(1080, 150, 1130, 250, 1080, 350);

        ctx.bezierCurveTo(1040, 440, 950, 460, 880, 410);

        ctx.bezierCurveTo(800, 350, 720, 410, 750, 500);

        ctx.bezierCurveTo(780, 600, 920, 630, 1030, 550);

        ctx.bezierCurveTo(1150, 650, 1060, 750, 920, 750);
        ctx.lineTo(700, 750);

        ctx.bezierCurveTo(560, 750, 520, 650, 590, 560);

        ctx.bezierCurveTo(650, 480, 600, 410, 510, 430);

        ctx.bezierCurveTo(400, 450, 350, 550, 420, 630);
        ctx.bezierCurveTo(300, 730, 120, 680, 120, 530);

        ctx.lineTo(120, 330);
        ctx.bezierCurveTo(120, 230, 120, 170, 150, 150);

        ctx.closePath();
    }

    // OUTER BARRIER
    makeTrack();
    ctx.strokeStyle = "#171b20";
    ctx.lineWidth = 155;
    ctx.lineJoin = "round";
    ctx.stroke();

    // WHITE KERBS
    makeTrack();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 130;
    ctx.setLineDash([]);
    ctx.stroke();

    // RED KERBS
    makeTrack();
    ctx.strokeStyle = "#e53935";
    ctx.lineWidth = 130;
    ctx.setLineDash([30, 30]);
    ctx.stroke();

    ctx.setLineDash([]);

    // ASPHALT
    makeTrack();
    ctx.strokeStyle = "#50565c";
    ctx.lineWidth = 100;
    ctx.stroke();

    // CENTRE LINE
    makeTrack();
    ctx.strokeStyle = "#858b91";
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 24]);
    ctx.stroke();
    ctx.setLineDash([]);

    // CHECKERED START / FINISH
    const square = 10;

    for (let row = 0; row < 10; row++) {
        for (let col = 0; col < 10; col++) {
            ctx.fillStyle = (row + col) % 2 === 0
                ? "#ffffff"
                : "#000000";

            ctx.fillRect(
                450 + col * square,
                95 + row * square,
                square,
                square
            );
        }
    }

    // TEMPORARY CHECKPOINT MARKERS
    checkpoints.forEach((checkpoint, index) => {
        ctx.beginPath();

        ctx.arc(
            checkpoint.x,
            checkpoint.y,
            checkpoint.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = index + 1 === nextCheckpoint
            ? "rgba(255, 255, 0, 0.35)"
            : "rgba(0, 100, 255, 0.25)";

        ctx.fill();

        ctx.strokeStyle = index + 1 === nextCheckpoint
            ? "yellow"
            : "blue";

        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = "white";
        ctx.font = "bold 20px Arial";
        ctx.fillText(
            String(index + 1),
            checkpoint.x - 6,
            checkpoint.y + 7
        );
    });
}

// GAME LOOP
function gameLoop() {

    if (raceStarted && !raceFinished) {
        const currentTime = performance.now();

        if (lastFrameTime !== 0) {
            raceTime += (currentTime - lastFrameTime) / 1000;
        }

        lastFrameTime = currentTime;

        const minutes = Math.floor(raceTime / 60);
        const seconds = Math.floor(raceTime % 60);

        timerDisplay.textContent =
            String(minutes).padStart(2, "0") + ":" +
            String(seconds).padStart(2, "0");

    } else {
        lastFrameTime = 0;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawTrack();
    updateCar();
    drawCar();

    requestAnimationFrame(gameLoop);
}

gameLoop();

// MAIN MENU BUTTON
const mainMenu = document.getElementById("mainMenu");
const gameScreen = document.getElementById("gameScreen");
const startButton = document.getElementById("startButton");

startButton.addEventListener("click", function() {
    mainMenu.style.display = "none";
    gameScreen.style.display = "block";
});
