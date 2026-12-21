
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

// TRACK COLLISION PATH
const trackPath = new Path2D();

trackPath.moveTo(150, 150);
trackPath.lineTo(850, 150);
trackPath.bezierCurveTo(1080, 150, 1130, 250, 1080, 350);
trackPath.bezierCurveTo(1040, 440, 950, 460, 880, 410);
trackPath.bezierCurveTo(800, 350, 720, 410, 750, 500);
trackPath.bezierCurveTo(780, 600, 920, 630, 1030, 550);
trackPath.bezierCurveTo(1150, 650, 1060, 750, 920, 750);
trackPath.lineTo(700, 750);
trackPath.bezierCurveTo(560, 750, 520, 650, 590, 560);
trackPath.bezierCurveTo(650, 480, 600, 410, 510, 430);
trackPath.bezierCurveTo(400, 450, 350, 550, 420, 630);
trackPath.bezierCurveTo(300, 730, 120, 680, 120, 530);
trackPath.lineTo(120, 330);
trackPath.bezierCurveTo(120, 230, 120, 170, 150, 150);
trackPath.closePath();

// CREATE TRACK COLLISION MAP
const collisionCanvas = document.createElement("canvas");
collisionCanvas.width = canvas.width;
collisionCanvas.height = canvas.height;

const collisionCtx = collisionCanvas.getContext("2d", {
    willReadFrequently: true
});

collisionCtx.lineWidth = 118;
collisionCtx.lineCap = "round";
collisionCtx.lineJoin = "round";
collisionCtx.strokeStyle = "#ffffff";
collisionCtx.stroke(trackPath);

const collisionPixels = collisionCtx.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
).data;

// CHECK WHETHER THE WHOLE CAR IS ON THE ROAD
function isCarOnTrack(x, y, angle) {
    const radians = angle * Math.PI / 180;
    const step = 4;

    // Slightly inset the collision area to avoid overly harsh edges
    const margin = 3;

    for (
        let localY = -car.height / 2 + margin;
        localY <= car.height / 2 - margin;
        localY += step
    ) {
        for (
            let localX = -car.width / 2 + margin;
            localX <= car.width / 2 - margin;
            localX += step
        ) {
            const px = Math.round(
                x +
                localX * Math.cos(radians) -
                localY * Math.sin(radians)
            );

            const py = Math.round(
                y +
                localX * Math.sin(radians) +
                localY * Math.cos(radians)
            );

            if (
                px < 0 ||
                py < 0 ||
                px >= canvas.width ||
                py >= canvas.height
            ) {
                return false;
            }

            const pixelIndex = (py * canvas.width + px) * 4;
            const alpha = collisionPixels[pixelIndex + 3];

            if (alpha < 100) {
                return false;
            }
        }
    }

    return true;
}

// SMOOTH COLLISION MOVEMENT
function moveCarWithCollision(dx, dy) {

    // Divide movement into small steps
    const steps = Math.max(
        1,
        Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))
    );

    const stepX = dx / steps;
    const stepY = dy / steps;

    let collided = false;
    let moved = false;

    for (let i = 0; i < steps; i++) {

        const nextX = car.x + stepX;
        const nextY = car.y + stepY;

        // Try normal movement first
        if (isCarOnTrack(nextX, nextY, car.angle)) {
            car.x = nextX;
            car.y = nextY;
            moved = true;
            continue;
        }

        collided = true;

        // If blocked, try sliding horizontally
        const canMoveX = isCarOnTrack(
            nextX,
            car.y,
            car.angle
        );

        // If blocked, try sliding vertically
        const canMoveY = isCarOnTrack(
            car.x,
            nextY,
            car.angle
        );

        if (canMoveX && canMoveY) {

            // Prefer the direction with more available movement
            if (Math.abs(stepX) >= Math.abs(stepY)) {
                car.x = nextX;
                moved = true;
            } else {
                car.y = nextY;
                moved = true;
            }

        } else if (canMoveX) {

            car.x = nextX;
            moved = true;

        } else if (canMoveY) {

            car.y = nextY;
            moved = true;

        } else {

            // Both directions blocked
            break;
        }
    }

    // Keep momentum when sliding against a wall
    if (collided && moved) {
        car.speed *= 0.985;
    }

    // Only heavily reduce speed if completely blocked
    if (collided && !moved) {
        car.speed *= 0.8;
    }
}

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

    // SAVE OLD ANGLE
    const oldAngle = car.angle;

    // STEERING
    if (keys["arrowleft"] || keys["a"]) {
        car.angle -= 3;
    }

    if (keys["arrowright"] || keys["d"]) {
        car.angle += 3;
    }

    // STOP ROTATION IF THE CAR WOULD CROSS THE TRACK EDGE
    if (!isCarOnTrack(car.x, car.y, car.angle)) {
        car.angle = oldAngle;
    }

    // MAXIMUM SPEED
    car.speed = Math.max(
        -car.maxSpeed,
        Math.min(car.maxSpeed, car.speed)
    );

    // FRICTION
    car.speed *= car.friction;

    // MOVEMENT WITH SMOOTH TRACK COLLISION
    const radians = car.angle * Math.PI / 180;

    const dx = Math.sin(radians) * car.speed;
    const dy = -Math.cos(radians) * car.speed;

    moveCarWithCollision(dx, dy);

    // ROTATION-AWARE SCREEN BOUNDARIES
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

    // GRASS BACKGROUND
    ctx.fillStyle = "#246b32";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ALTERNATING GRASS STRIPES
    for (let y = 0; y < 800; y += 80) {

        ctx.fillStyle = "#2d7939";
        ctx.fillRect(0, y, 1200, 35);
    }

    // GRASS DETAILS
    for (let i = 0; i < 180; i++) {

        const x = (i * 137) % 1200;
        const y = (i * 83) % 800;

        ctx.fillStyle = i % 2 === 0
            ? "rgba(130,190,90,0.18)"
            : "rgba(10,45,20,0.18)";

        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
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

    // TRACK SHADOW
    ctx.save();

    makeTrack();
    ctx.strokeStyle = "#111713";
    ctx.lineWidth = 165;
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 22;
    ctx.stroke();

    ctx.restore();

    // OUTER TRACK BARRIER
    makeTrack();
    ctx.strokeStyle = "#20252b";
    ctx.lineWidth = 150;
    ctx.lineJoin = "round";
    ctx.stroke();

    // WHITE KERBS
    makeTrack();
    ctx.strokeStyle = "#eeeeee";
    ctx.lineWidth = 118;
    ctx.setLineDash([]);
    ctx.stroke();

    // RED KERBS
    makeTrack();
    ctx.strokeStyle = "#e53935";
    ctx.lineWidth = 118;
    ctx.setLineDash([25, 25]);
    ctx.stroke();

    ctx.setLineDash([]);

    // ASPHALT
    makeTrack();
    ctx.strokeStyle = "#454b52";
    ctx.lineWidth = 100;
    ctx.stroke();

    // ASPHALT INNER EDGE
    makeTrack();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // ROAD SURFACE TEXTURE
    ctx.save();

    makeTrack();
    ctx.clip();

    for (let i = 0; i < 500; i++) {

        const x = (i * 71) % 1200;
        const y = (i * 113) % 800;

        ctx.fillStyle = i % 2 === 0
            ? "rgba(255,255,255,0.035)"
            : "rgba(0,0,0,0.06)";

        ctx.fillRect(x, y, 3, 3);
    }

    ctx.restore();

    // CHECKERED START / FINISH LINE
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

    // CHECKPOINT MARKERS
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



const fullscreenBtn = document.getElementById("fullscreenBtn");

fullscreenBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
    } else {
        document.exitFullscreen();
    }
});