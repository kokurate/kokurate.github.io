// The pixel cursor.
//
// A see-through canvas covers the page. It is 3 times smaller than the window
// and then stretched, so one pixel on the canvas looks like one big LCD dot.
//
// It draws three things:
//   1. the arrow
//   2. a trail behind it, because old LCD screens were slow to clear
//   3. four corners that lock on to the link or button under the arrow

const DOT = 3;                  // the same as --dot in css/style.css
const TRAIL_LENGTH = 7;         // more = a longer trail
const CORNER_LENGTH = 4;        // in dots
const LOCK_SPEED = 0.3;         // 0.1 = slow, 1 = instant

// o = dark dot, x = light edge, so the arrow shows on dark things too
const ARROW = [
    'x.........',
    'xx........',
    'xox.......',
    'xoox......',
    'xooox.....',
    'xoooox....',
    'xooooox...',
    'xoooooox..',
    'xoooxxxxx.',
    'xooxoox...',
    'xox.xoox..',
    'xx..xoox..',
    '.....xx...',
];

const canvas = document.createElement('canvas');
const pen = canvas.getContext('2d');
const colors = getComputedStyle(document.documentElement);

let mouse = null;               // where the arrow is, in dots
let trail = [];                 // where the arrow was
let target = null;              // the link or button under the arrow
let corners = null;             // where the four corners are now
let isPressed = false;


// ---------- Drawing ----------

function drawArrow(position, opacity, onlyDarkDots) {
    pen.globalAlpha = opacity;

    ARROW.forEach((row, y) => {
        [...row].forEach((dot, x) => {
            if (dot === '.') return;
            if (dot === 'x' && onlyDarkDots) return;

            pen.fillStyle = colors.getPropertyValue(dot === 'o' ? '--ink' : '--screen');
            pen.fillRect(position.x + x, position.y + y, 1, 1);
        });
    });

    pen.globalAlpha = 1;
}

function drawTrail() {
    trail.forEach((position, age) => {
        const opacity = 0.22 * (1 - age / TRAIL_LENGTH);
        drawArrow(position, opacity, true);
    });
}

function drawCorners() {
    const left = Math.round(corners.left);
    const top = Math.round(corners.top);
    const right = Math.round(corners.right);
    const bottom = Math.round(corners.bottom);
    const length = CORNER_LENGTH;

    pen.fillStyle = colors.getPropertyValue('--ink');

    // Each corner is one flat line and one standing line.
    pen.fillRect(left, top, length, 1);
    pen.fillRect(left, top, 1, length);

    pen.fillRect(right - length, top, length, 1);
    pen.fillRect(right - 1, top, 1, length);

    pen.fillRect(left, bottom - 1, length, 1);
    pen.fillRect(left, bottom - length, 1, length);

    pen.fillRect(right - length, bottom - 1, length, 1);
    pen.fillRect(right - 1, bottom - length, 1, length);
}


// ---------- Moving ----------

// Slide the corners a little closer to the target on every frame.
function moveCorners() {
    if (!target || !target.isConnected) {
        corners = null;
        return;
    }

    // The corners start at the arrow and open up from there.
    if (!corners) {
        corners = { left: mouse.x, top: mouse.y, right: mouse.x, bottom: mouse.y };
    }

    const box = target.getBoundingClientRect();

    let space = 2;                                          // a little outside the link
    if (isPressed) space = 0;                               // squeeze while clicking
    if (target.closest('.screen-title')) space = -2;        // inside, on the dark title bar

    const goal = {
        left: box.left / DOT - space,
        top: box.top / DOT - space,
        right: box.right / DOT + space,
        bottom: box.bottom / DOT + space,
    };

    for (const side in goal) {
        corners[side] += (goal[side] - corners[side]) * LOCK_SPEED;
    }
}

function moveTrail() {
    const last = trail[0];
    const hasMoved = !last || last.x !== mouse.x || last.y !== mouse.y;

    if (hasMoved) trail.unshift({ ...mouse });
    if (!hasMoved || trail.length > TRAIL_LENGTH) trail.pop();
}

// This runs about 60 times a second.
function drawFrame() {
    pen.clearRect(0, 0, canvas.width, canvas.height);

    if (mouse) {
        moveTrail();
        moveCorners();

        drawTrail();
        if (corners) drawCorners();
        drawArrow(mouse, 1, false);
    }

    requestAnimationFrame(drawFrame);
}


// ---------- Listening to the mouse ----------

function fitCanvasToWindow() {
    canvas.width = Math.ceil(window.innerWidth / DOT);
    canvas.height = Math.ceil(window.innerHeight / DOT);
    canvas.style.width = `${canvas.width * DOT}px`;
    canvas.style.height = `${canvas.height * DOT}px`;
}

function hideCursor() {
    mouse = null;
    target = null;
    corners = null;
    trail = [];
}

function startCursor() {
    canvas.id = 'cursor';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    document.documentElement.classList.add('pixel-cursor');

    fitCanvasToWindow();
    window.addEventListener('resize', fitCanvasToWindow);

    document.addEventListener('mousemove', (event) => {
        // Text boxes keep the normal text cursor.
        if (event.target.closest('input, textarea')) {
            hideCursor();
            return;
        }

        mouse = {
            x: Math.floor(event.clientX / DOT),
            y: Math.floor(event.clientY / DOT),
        };
    });

    document.addEventListener('mouseover', (event) => {
        target = event.target.closest('a, button');
    });

    document.addEventListener('mousedown', () => { isPressed = true; });
    document.addEventListener('mouseup', () => { isPressed = false; });
    document.documentElement.addEventListener('mouseleave', hideCursor);

    drawFrame();
}

// Only for people with a mouse who have not turned off animations.
const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const wantsLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hasMouse && !wantsLessMotion) startCursor();
