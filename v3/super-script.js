import { animState, initMakeShapes } from './make-shapes.js';

const svg = document.getElementById('demo');
const viewport = document.getElementById('viewport');
const shapes = document.getElementById('shape-container');
const options = document.getElementById('modeOptions');
const playback = document.getElementById('playback');
const steer = initMakeShapes(shapes);

function setPlaying(value) {
	animState.isRunning = value;
	playback.textContent = value ? 'Pause' : 'Play';
}

playback.addEventListener('click', () => setPlaying(!animState.isRunning));
document.getElementById('app-header').addEventListener('click', event => {
	if (event.target !== playback) options.classList.toggle('hide');
});

function toggle(mode, enabled) {
	animState[mode] = enabled;
	options.querySelector(`[data-mode="${mode}"]`).classList.toggle('active', enabled);
}

options.addEventListener('click', ({ target }) => {
	const { mode, shape, blend } = target.dataset;
	if (!mode) return;
	const enabled = !target.classList.contains('active');
	if (mode === 'shape') {
		animState.activeShapes[shape] = enabled;
	} else if (mode === 'gradient' || mode === 'filter') {
		animState.background[mode] = enabled;
	} else if (['invert', 'isolate', 'blur', 'transition', 'follow'].includes(mode)) {
		toggle(mode, enabled);
		return;
	} else {
		const group = blend ? '[data-blend]' : '[data-mode="regular"], [data-mode="transparent"], [data-mode="alternate"]';
		options.querySelectorAll(group).forEach(button => button.classList.toggle('active', button === target));
		if (blend) animState.blendMode = blend === 'none' ? 'normal' : blend;
		else animState.fillEffect = mode;
		return;
	}
	target.classList.toggle('active', enabled);
});

// Convert from screen coordinates after viewBox scaling, letterboxing and pan/zoom.
function local(element, x, y) {
	return new DOMPoint(x, y).matrixTransform(element.getScreenCTM().inverse());
}

function direct(x, y) {
	toggle('follow', false);
	steer(local(shapes, x, y));
	setPlaying(true);
}

const pointers = new Map();
let tap;
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function moveView(from, to, ratio) {
	const a = local(svg, from.x, from.y);
	const b = local(svg, to.x, to.y);
	const next = Math.max(0.2, Math.min(8, scale * ratio));
	offsetX = b.x - (a.x - offsetX) * next / scale;
	offsetY = b.y - (a.y - offsetY) * next / scale;
	scale = next;
	viewport.setAttribute('transform', `translate(${offsetX} ${offsetY}) scale(${scale})`);
}

function gesture() {
	const [a, b = a] = pointers.values();
	return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
		distance: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
}

svg.addEventListener('pointerdown', e => {
	if (e.button !== 0) return;
	svg.setPointerCapture(e.pointerId);
	pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
	tap = pointers.size === 1 ? gesture() : null;
});

const nearStart = e => tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= 8;
svg.addEventListener('pointermove', e => {
	if (!pointers.has(e.pointerId) || nearStart(e)) return;
	tap = null;
	const before = gesture();
	pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
	const after = gesture();
	moveView(before, after, after.distance / before.distance);
});

function finish(e) {
	if (!pointers.delete(e.pointerId)) return;
	if (e.type === 'pointerup' && nearStart(e)) direct(e.clientX, e.clientY);
	tap = null;
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
	svg.addEventListener(type, finish);
}
svg.addEventListener('wheel', e => {
	e.preventDefault();
	const point = { x: e.clientX, y: e.clientY };
	moveView(point, point, Math.exp(-e.deltaY * 0.001));
}, { passive: false });

svg.addEventListener('dblclick', () => navigator.clipboard?.writeText(svg.outerHTML));
