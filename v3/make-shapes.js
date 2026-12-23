import { getSVGTemplate, applyAttributes } from './utils.js';
import { initGradientMan } from './gradienter.js';
import { createPlotline } from './make-polyline.js';
import { frameRate } from './frame-rate.js';

class CircularBuffer {
	constructor(size) {
		this.size = size;
		this.index = 0;
		this.items = new Array(size);
	}
	
	next() {
		const item = this.items[this.index];
		this.index = (this.index + 1) % this.size;
		return item;
	}
	
	set(i, el) {
		this.items[i] = el;
	}
	
	[Symbol.iterator]() {
		return this.items.values();
	}
}

const renderedShapes = { circle: [], rect: [], polyline: [] };

export const animState = {
	isRunning: true,
	fillEffect: 'regular',
	blendMode: 'normal',
	invert: 0,
	isolate: false,
	transition: true,
	blur: false,
	follow: false,
	activeShapes: { circle: true, rect: false, polyline: false },
	background: { filter: true, gradient: true, defaultFill: '#222222' },
	renderedShapes,
	lastPoint: { x: 0, y: 0 },
};

window.animState = animState;

export const circleMaker = (svgEl) => {
	const pool = new CircularBuffer(50);
	const svg = svgEl.closest('svg');
	const active = renderedShapes.circle;
	for (let i = 0; i < pool.size; i++) {
		pool.set(i, getSVGTemplate(svg, 'basic-circle', {}));
	}

	// Move only the emitter. Older rings retain the path to the new destination.
	const { x, y, width, height } = svg.viewBox.baseVal;
	const center = { x: x + width / 2, y: y + height / 2 };
	let destination = { ...center };
	let time = 0;
	const steer = (point) => { destination = point; };

	function step(dt) {
		// Leave a ring detached for one sample before reusing it.
		if (!animState.activeShapes.circle || active.length >= pool.size - 1) {
			active.shift()?.remove();
		}
		if (!animState.activeShapes.circle) return;

		time += dt;
		const ease = 1 - Math.exp(-dt / 0.36);
		center.x += (destination.x - center.x) * ease;
		center.y += (destination.y - center.y) * ease;

		const angle = time * 0.86;
		const cx = center.x + 45 * Math.cos(angle) + 18 * Math.sin(time * 1.53);
		const cy = center.y + 45 * Math.sin(angle) + 18 * Math.sin(time * 1.21);
		const radius = 112 + 70 * Math.sin(time * 0.76);
		const hue = (210 + time * 48) % 360;
		const fill = animState.fillEffect === 'transparent' ? 0.004 :
			animState.fillEffect === 'alternate' ? (Math.sin(time * 4) > 0 ? 0.64 : 0.025) :
			0.27 + 0.16 * Math.cos(time * 2);
		const circle = pool.next();
		applyAttributes(circle, {
			attrs: { cx, cy, r: radius },
			style: {
				fill: `hsla(${hue}, 100%, 50%, ${fill})`,
				stroke: 'rgba(255,255,255,0.52)',
				strokeWidth: 0.85,
				mixBlendMode: animState.blendMode,
				filter: animState.blur ? 'blur(5px)' : 'none',
			},
		});
		svgEl.append(circle);
		active.push(circle);
	}
	return { step, steer };
};

export const rectMaker = (svgEl, angleStep = 0.02, tStep = 0.05) => {
	let rafID = null;
	let isRunning = false;
	let hueRotate = 180;
	let angle = 0;
	let t = 0;
	let cx = 200;
	let cy = 250;
	let radius = 41;
	let radiusStep = 0.9;
	let opacityStep = 0.0075;
	let orbitStep = 2;
	
	let borderRadius = 1
	let borderRadiusStep = 0.5
	
	let opacity = 0.6;
	let circleCounter = 0;
	let rotoMod = 2
	const svgCanvas = svgEl.closest('svg')
	
	const frameSize = 0
	let frameWindow = 0;
	
	
	const createRect = (delta) => {
		frameWindow += delta
		
		if (animState.isRunning && frameWindow > frameSize) {
			frameWindow = 0
			
			angle -= angleStep;
			t += tStep;
			hueRotate++
			
			opacityStep = opacity > 0.6 || opacity <= 0.1 ? -opacityStep : opacityStep;
			opacity = opacity + opacityStep;
			
			radiusStep = radius > 180 || radius <= 12 ? -radiusStep : radiusStep;
			radius = radius + radiusStep;
			
			rotoMod = rotoMod === 2 ? 6 : 2
			
			borderRadiusStep = borderRadius >= 20 || borderRadius <= 0 ? -borderRadiusStep : borderRadiusStep;
			borderRadius = borderRadius + borderRadiusStep;
			orbitStep = cx >= 50 || cx <= 2 ? -orbitStep : orbitStep;
			
			cx = cx + orbitStep;
			cy = cy + orbitStep;
			
			if (renderedShapes.rect.length <= 20) {
				const orbitX = cx + 100 * Math.cos(angle);
				const orbitY = cy + 100 * Math.sin(angle);
				
				const rect = getSVGTemplate(svgCanvas, 'basic-rect', {
					style: {
						fill: `hsla(${hueRotate}, 100%, 50%, ${opacity/2})`,
						filter: `drop-shadow(0 0 5px #00000030)`,
						// 'mix-blend-mode': 'overlay',
						// 'mix-blend-mode': 'darken',
						'mix-blend-mode': 'color',
						isolation: 'isolate',
						rx: borderRadius,
						ry: borderRadius,
					},
					attrs: {
						width: radius,
						height: radius,
						transform: `translate(${orbitX},${orbitY}) rotate(${hueRotate*rotoMod})`,
						rx: borderRadius,
						ry: borderRadius,
						
					}
				});
				
				svgEl.append(rect)
				renderedShapes.rect.push(rect)
			} else {
				renderedShapes.rect.shift().remove();
			}
			
		}
	}
	
	return createRect
}

export const polylinerMaker = (svgEl, angleStep = 0.02, tStep = 0.05) => {
	let rafID = null;
	let isRunning = false;
	let hueRotate = 180;
	let angle = 0;
	let t = 0;
	let cx = 200;
	let cy = 250;
	let orbitX = cx;
	let orbitY = cy;
	
	let radius = 41;
	let radiusStep = 0.9;
	let opacityStep = 0.0075;
	let orbitStep = 2;
	
	let borderRadius = 1
	let borderRadiusStep = 0.5
	
	let opacity = 0.6;
	let circleCounter = 0;
	let rotoMod = 2
	const svgCanvas = svgEl.closest('svg')
	
	let opa2 = 50;
	let opaNeg = 1;
	let opa2Step = -2;
	let blurStep = 0.25;
	let blur = '0px';
	let invert = 0
	
	
	const frameSize = 256
	let frameWindow = 0;
	
	const polyline = createPlotline(svgEl, [])
	svgEl.append(polyline)
	renderedShapes.polyline.push(polyline);
	
	
	const updatePolyline = (delta = 0) => {
		frameWindow += delta;
		
		// if (animState.isRunning && frameWindow > frameSize) {
		// frameWindow = 0
		
		angle += angleStep;
		t += tStep;
		hueRotate++
		
		opacityStep = opacity > 0.8 || opacity <= 0.1 ? -opacityStep : opacityStep;
		opacity = opacity + opacityStep;
		radiusStep = radius > 150 || radius <= 25 ? -radiusStep : radiusStep;
		radius = radius + radiusStep;
		
		orbitStep = cx >= 200 || cx <= 40 ? -orbitStep : orbitStep;
		cx = cx + orbitStep * (Math.random() * 10);
		cy = cy + orbitStep * (Math.random() * 10);
		
		orbitX = cx * Math.cos(angle);
		orbitY = cy * Math.sin(angle);
		
		if (opa2 >= 80 || opa2 <= 10) {
			opa2Step = -opa2Step
		}
		
		opa2 = opa2 + opa2Step;
		opaNeg = opaNeg + opa2Step;
		
		let fillEffect
		let contrast
		
		switch (animState.fillEffect) {
			case 'regular':
				fillEffect = opa2 / 200;
				break;
			case 'transparent': {
				fillEffect = opa2 / 10000;
				contrast = 5
			}
			break;
			case 'alternate':
				fillEffect = opaNeg / 10;
				break;
			default:
				fillEffect = opa2 / 100;
		}
		
		
		const rand = Math.random() * 10
		const strokeWidth = opacity * (Math.random() * 10);
		blur = animState.blur ? '10px' : '0.05px'
		const transition = animState.transition ? '10.25s ease-out !important' : '1.125s ease-out !important'
		let invert = animState.invert
		const points = polyline.firstElementChild.points;
		if (points.numberOfItems >= 256) points.removeItem(0);
		animState.lastPoint = polyline.appendPoint({ x: orbitX, y: orbitY })
		
		if (animState.isRunning && frameWindow > frameSize) {
			frameWindow = 0
			
			
			applyAttributes(polyline.firstElementChild, {
				style: {
					fill: `hsla(${hueRotate - rand}, 100%, 50%, ${fillEffect})`,
					stroke: `hsla(${-hueRotate-1}, ${frameWindow}%, 100%, ${opa2/100})`,
					strokeWidth,
					
					filter: `blur(${blur}) invert(${invert}) opacity(${opa2/10}) drop-shadow(0 0 5px #00000030)`,
					'mix-blend-mode': animState.blendMode,
					isolation: animState.isolate ? 'isolate' : null,
					transition,
				},
				attrs: {
					// transform: `translate(${orbitX},${orbitY}) rotate(${0})`,
					// r: radius - strokeWidth,
				}
			});
			
		}
	}
	
	
	return updatePolyline
}


export function initMakeShapes(svgEl) {
	const svg = svgEl.closest('svg');
	const fpsDisplay = document.getElementById('fps');
	const shapeCount = document.getElementById('shape-count');
	const lastPoint = document.getElementById('last-point');
	const gradient = initGradientMan(64);
	const circles = circleMaker(svgEl);
	const rectangles = rectMaker(svgEl);
	const line = polylinerMaker(svgEl);
	const sampleMs = 1000 / 30;
	let previous;
	let elapsed = 0;

	function draw(timestamp) {
		requestAnimationFrame(draw);
		const delta = Math.min(100, timestamp - (previous ?? timestamp));
		previous = timestamp;
		if (!animState.isRunning || !delta) return;

		elapsed += delta;
		while (elapsed >= sampleMs) {
			elapsed -= sampleMs;
			const { polyline, rect } = animState.activeShapes;
			renderedShapes.polyline[0].style.display = polyline ? '' : 'none';
			if (polyline) {
				line(sampleMs);
				const { x, y } = animState.lastPoint;
				lastPoint.textContent = `${Math.round(x)}, ${Math.round(y)}`;
				if (animState.follow) circles.steer(animState.lastPoint);
			} else {
				lastPoint.textContent = '';
			}
			if (rect) rectangles(sampleMs);
			else renderedShapes.rect.shift()?.remove();
			circles.step(sampleMs / 1000);
		}
		fpsDisplay.textContent = 'fps: ' + frameRate(delta);
		shapeCount.textContent = 'cnt: ' + renderedShapes.circle.length;
		const bg = animState.background;
		svg.style.background = bg.gradient ? gradient().background : bg.defaultFill;
		svg.style.filter = bg.filter ? 'contrast(1.1) brightness(1.05)' : 'none';
		svgEl.style.filter = animState.invert ? 'invert(1)' : 'none';
		svgEl.style.isolation = animState.isolate ? 'isolate' : 'auto';
		svgEl.classList.toggle('fade-in', animState.transition);
	}

	requestAnimationFrame(draw);
	return circles.steer;
}
