// The small things that make the pager feel alive:
// the clock, the dark theme, the keyboard and the eyes.
//
// Opening a screen needs no JavaScript. css/style.css does that.


// ---------- Clock ----------

const dateText = document.querySelector('#date');
const timeText = document.querySelector('#time');

function updateClock() {
    const now = new Date();

    const weekday = now.toLocaleDateString('en-GB', { weekday: 'short' });
    const date = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');

    dateText.innerHTML = `<span class="weekday">${weekday}</span> ${date}`;
    timeText.innerHTML = `${hours}<span class="colon">:</span>${minutes}`;
}

updateClock();
setInterval(updateClock, 10 * 1000);    // every 10 seconds


// ---------- Time in the current job ----------
// Turns data-start="2026-11" into something like ", 2 mos".

const timeInJob = document.querySelector('#time-in-job');

function updateTimeInJob() {
    const [startYear, startMonth] = timeInJob.dataset.start.split('-').map(Number);
    const now = new Date();

    // The first month counts too, the same way LinkedIn does it.
    const totalMonths = (now.getFullYear() - startYear) * 12 + (now.getMonth() + 1 - startMonth) + 1;
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;

    const parts = [];
    if (years > 0) parts.push(years === 1 ? '1 yr' : `${years} yrs`);
    if (months > 0) parts.push(months === 1 ? '1 mo' : `${months} mos`);

    timeInJob.textContent = `, ${parts.join(' ')}`;
}

updateTimeInJob();


// ---------- Dark and light ----------
// The page always opens in light. That is set in index.html:
// <html lang="en" data-theme="light">

const page = document.documentElement;
const themeButton = document.querySelector('#theme-button');

themeButton.addEventListener('click', () => {
    const isDark = page.dataset.theme === 'dark';

    page.dataset.theme = isDark ? 'light' : 'dark';

    // The button names the theme you will get when you press it.
    themeButton.textContent = isDark ? 'Dark' : 'Light';
});


// ---------- Menu ----------
// The selected row is simply the one that has focus.

const menuLinks = [...document.querySelectorAll('.menu a')];

function selectRow(number) {
    // Going past the last row starts again at the first one.
    const row = (number + menuLinks.length) % menuLinks.length;
    menuLinks[row].focus({ preventScroll: true });
}

menuLinks.forEach((link, number) => {
    link.addEventListener('mouseenter', () => selectRow(number));
});

function isHomeOpen() {
    return location.hash === '' || location.hash === '#home';
}

document.addEventListener('keydown', (event) => {
    const isTyping = event.target.matches('input, textarea');
    if (isTyping) return;

    if (event.key === 'Escape') {
        location.hash = '#home';
        return;
    }

    if (!isHomeOpen()) return;

    // If nothing has focus yet, the first row is the selected one.
    const selected = Math.max(0, menuLinks.indexOf(document.activeElement));

    if (event.key === 'ArrowDown') {
        event.preventDefault();
        selectRow(selected + 1);
    }

    if (event.key === 'ArrowUp') {
        event.preventDefault();
        selectRow(selected - 1);
    }

    if (event.key === 'Enter' && document.activeElement === document.body) {
        menuLinks[0].click();
    }
});

// Coming back home selects the row you came from.
window.addEventListener('hashchange', (event) => {
    if (!isHomeOpen()) return;

    const previousScreen = new URL(event.oldURL).hash;
    const row = menuLinks.findIndex((link) => link.hash === previousScreen);
    if (row >= 0) selectRow(row);
});


// ---------- Eyes that follow the mouse ----------

const face = document.querySelector('.face');

document.addEventListener('mousemove', (event) => {
    const box = face.getBoundingClientRect();
    const distanceX = event.clientX - (box.left + box.width / 2);
    const distanceY = event.clientY - (box.top + box.height / 2);

    // -1 is left or up, 1 is right or down, 0 is close to the middle.
    const lookX = Math.abs(distanceX) < 40 ? 0 : Math.sign(distanceX);
    const lookY = Math.abs(distanceY) < 40 ? 0 : Math.sign(distanceY);

    face.style.setProperty('--look-x', lookX);
    face.style.setProperty('--look-y', lookY);
});
