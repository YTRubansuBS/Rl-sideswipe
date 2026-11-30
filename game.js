const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.querySelector(".score");
const messageEl = document.querySelector(".message");
const boostEl = document.querySelector(".boost");

const CANVAS_W = 1000;
const CANVAS_H = 500;

const FIELD = {
  left: 60,
  right: 940,
  top: 0,
  bottom: CANVAS_H
};

const GOAL_TOP = 130;
const GOAL_BOTTOM = 370;

const GRAVITY = 0.42;
const FRICTION = 0.86;
const MAX_SPEED = 8;
const BALL_R = 12;
const CAR_W = 70;
const CAR_H = 42;

let paused = true;
let score = {
  left: 0,
  right: 0
};

let message = "Appuie sur P pour démarrer";

const keys = {};
let jumpLock = false;

const player = makeCar(220, "#39a1f1");
const ai = makeCar(780, "#e94e5f");

const ball = {
  x: 500,
  y: 240,
  vx: 0,
  vy: 0,
  r: BALL_R
};

function makeCar(x, color) {
  return {
    x,
    y: CANVAS_H - CAR_H,
    w: CAR_W,
    h: CAR_H,
    vx: 0,
    vy: 0,
    onGround: true,
    doubleJump: false,
    boost: 100,
    color
  };
}

function resetGame() {
  player.x = 220;
  player.y = CANVAS_H - CAR_H;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.doubleJump = false;
  player.boost = 100;

  ai.x = 780;
  ai.y = CANVAS_H - CAR_H;
  ai.vx = 0;
  ai.vy = 0;
  ai.onGround = true;
  ai.doubleJump = false;
  ai.boost = 100;

  ball.x = 500;
  ball.y = 240;
  ball.vx = 0;
  ball.vy = 0;
}

function scoreGoal(side) {
  if (side === "left") {
    score.right++;
    message = "But ! AI score";
  } else {
    score.left++;
    message = "But ! Player score";
  }

  paused = true;

  setTimeout(() => {
    resetGame();
    paused = false;
    message = "";
  }, 1200);
}

function toggleGame() {
  paused = !paused;

  if (!paused) {
    message = "";
  } else {
    message = "Pause";
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizedKey(key) {
  if (key === "a") return "left";
  if (key === "d") return "right";
  if (key === "arrowleft") return "left";
  if (key === "arrowright") return "right";
  if (key === " ") return "space";
  return key;
}

function tryJump(car) {
  if (paused) return;

  if (car.onGround) {
    car.vy = -12;
    car.onGround = false;
    car.doubleJump = false;
  } else if (!car.doubleJump) {
    car.vy = -9;
    car.doubleJump = true;
  }
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (
    key === "arrowleft" ||
    key === "arrowright" ||
    key === "arrowup" ||
    key === "arrowdown" ||
    key === " "
  ) {
    event.preventDefault();
  }

  if (key === "p") {
    toggleGame();
  }

  if (key === "w" || key === "arrowup") {
    if (!jumpLock) {
      jumpLock = true;
      tryJump(player);
    }
  }

  keys[normalizedKey(key)] = true;
});

document.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();

  if (key === "w" || key === "arrowup") {
    jumpLock = false;
  }

  keys[normalizedKey(key)] = false;
});

document.querySelectorAll(".btn").forEach((btn) => {
  const key = btn.dataset.key;

  if (key === "jump") {
    btn.addEventListener("click", () => {
      tryJump(player);
    });
  }

  if (key === "pause") {
    btn.addEventListener("click", () => {
      toggleGame();
    });
  }

  if (key === "left" || key === "right" || key === "space") {
    btn.addEventListener("pointerdown", () => {
      keys[key] = true;
    });

    btn.addEventListener("pointerup", () => {
      keys[key] = false;
    });

    btn.addEventListener("mouseleave", () => {
      keys[key] = false;
    });
  }
});

function updateCar(car) {
  if (car === player) {
    if (keys.left) {
      car.vx -= 0.6;
    }

    if (keys.right) {
      car.vx += 0.6;
    }

    if (keys.space && car.boost > 0) {
      car.boost = Math.max(0, car.boost - 0.25);

      if (car.vx > 0) {
        car.vx += 0.35;
      } else if (car.vx < 0) {
        car.vx -= 0.35;
      } else {
        car.vx += 0.15;
      }
    }

    if (!keys.left && !keys.right) {
      car.vx *= 0.84;
    }
  } else {
    const targetX = ball.x - 45;

    if (targetX > car.x + 10) {
      car.vx += 0.45;
    }

    if (targetX < car.x - 10) {
      car.vx -= 0.45;
    }

    if (
      Math.abs(ball.x - car.x) < 100 &&
      ball.y < 270 &&
      car.boost > 0
    ) {
      car.boost = Math.max(0, car.boost - 0.15);

      if (car.vx > 0) {
        car.vx += 0.22;
      } else if (car.vx < 0) {
        car.vx -= 0.22;
      }
    }

    if (ball.y < 260) {
      tryJump(ai);
    }

    car.vx *= FRICTION;
  }

  car.vx = clamp(car.vx, -MAX_SPEED, MAX_SPEED);

  car.vy += GRAVITY;

  car.x += car.vx;
  car.y += car.vy;

  if (car.y > CANVAS_H - car.h) {
    car.y = CANVAS_H - car.h;
    car.vy = 0;
    car.onGround = true;
    car.doubleJump = false;
  }

  if (car.y < 0) {
    car.y = 0;
    car.vy = 0;
  }

  if (car.x < FIELD.left) {
    car.x = FIELD.left;
    car.vx = 0;
  }

  if (car.x + car.w > FIELD.right) {
    car.x = FIELD.right - car.w;
    car.vx = 0;
  }
}

function collideBallWithCar(car) {
  const closestX = clamp(ball.x, car.x, car.x + car.w);
  const closestY = clamp(ball.y, car.y, car.y + car.h);

  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < ball.r) {
    if (dist === 0) {
      dx = 0;
      dy = -1;
      dist = 1;
    }

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = ball.r - dist;

    ball.x += nx * overlap;
    ball.y += ny * overlap;

    const relativeVX = ball.vx - car.vx;
    const relativeVY = ball.vy - car.vy;

    const vn = relativeVX * nx + relativeVY * ny;

    if (vn < 0) {
      const bounce = 1.35;
      ball.vx += -vn * nx * bounce;
      ball.vy += -vn * ny * bounce;
    }

    ball.vx += car.vx * 0.5;
    ball.vy += car.vy * 0.5;

    ball.vx = clamp(ball.vx, -18, 18);
    ball.vy = clamp(ball.vy, -18, 18);

    car.vx += nx * 0.35;
    car.vy += ny * 0.2;
  }
}

function updateBall() {
  ball.vy += GRAVITY;
  ball.vx *= 0.985;

  ball.x += ball.vx;
  ball.y += ball.vy;

  collideBallWithCar(player);
  collideBallWithCar(ai);

  if (ball.y < ball.r) {
    ball.y = ball.r;
    ball.vy = Math.abs(ball.vy) * 0.7;
  }

  if (ball.y > CANVAS_H - ball.r) {
    ball.y = CANVAS_H - ball.r;
    ball.vy = -Math.abs(ball.vy) * 0.7;
  }

  if (ball.x < FIELD.left) {
    if (ball.y >= GOAL_TOP && ball.y <= GOAL_BOTTOM) {
      scoreGoal("left");
      return;
    }

    ball.x = FIELD.left
