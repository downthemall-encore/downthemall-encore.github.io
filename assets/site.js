/* DownThemAll! Encore: page behaviour. Every page works without it; this adds the motion and the demos. */
"use strict";
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = (el, fn, opts = {threshold: .35}) => {
	const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (io.unobserve(e.target), fn(e.target))), opts);
	io.observe(el);
};

/* Light or dark: follows the system until you choose, and remembers the choice on this device */
{
	const btn = $(".theme"), root = document.documentElement, sys = matchMedia("(prefers-color-scheme: dark)");
	const now = () => root.dataset.theme || (sys.matches ? "dark" : "light");
	const show = () => { btn.dataset.now = now(); btn.setAttribute("aria-label", `Switch to ${now() === "dark" ? "light" : "dark"} mode`); };
	btn.hidden = false;
	btn.addEventListener("click", () => {
		const to = now() === "dark" ? "light" : "dark", same = to === (sys.matches ? "dark" : "light");
		// choosing what the system already shows goes back to following the system
		if (same) { delete root.dataset.theme; } else { root.dataset.theme = to; }
		try { same ? localStorage.removeItem("theme") : localStorage.setItem("theme", to); } catch (ex) { /* private mode: the choice lasts for this page */ }
		show();
	});
	sys.addEventListener("change", show);
	show();
}

/* Reading progress, as a segmented bar */
{
	const bar = $(".read");
	const set = () => bar.style.setProperty("--r", Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
	addEventListener("scroll", set, {passive: true});
	set();
}

/* Hero: the name arrives in four pieces at once */
{
	const mark = $(".mark"), dl = $(".dl");
	if (mark && !still) {
		const segs = $$(".seg", mark), bars = $$(".dl-bar i", dl), text = $(".dl-text", dl), word = $(".mark-b", mark);
		const done = text.textContent, speed = [1.25, .8, 1.05, .68], t0 = performance.now() + 350, len = 2600;
		mark.classList.remove("ok"); dl.classList.remove("ok");
		const step = now => {
			const t = Math.max(0, now - t0) / len;
			// the third connection stalls for a moment, then carries on
			const ps = speed.map((s, i) => Math.min(1, (i === 2 ? Math.max(Math.min(t, .3), t - .22) : t) * s * 1.18));
			ps.forEach((p, i) => { segs[i].style.setProperty("--p", p); bars[i].style.setProperty("--p", p); });
			const all = ps.reduce((a, b) => a + b) / 4;
			word.style.setProperty("--pt", all);
			if (all < 1) {
				text.textContent = `Downloading over 4 connections, ${Math.round(all * 100)}%`;
				requestAnimationFrame(step);
			}
			else {
				text.textContent = done;
				mark.classList.add("ok"); dl.classList.add("ok");
			}
		};
		requestAnimationFrame(step);
	}
}

/* Hero: the Manager, acted out */
{
	const list = $(".mgr-list[data-live]");
	if (list) {
		const ICON = {
			run: '<svg viewBox="0 0 10 10"><path d="M3 1.6v6.8L8.6 5z"/></svg>',
			hold: '<svg viewBox="0 0 10 10"><path d="M2.4 1.8h1.9v6.4H2.4zm3.3 0h1.9v6.4H5.7z"/></svg>',
			done: '<svg viewBox="0 0 10 10"><path d="M4.1 8.3 1.3 5.5l1.2-1.2 1.6 1.6 3.5-3.6 1.2 1.2z"/></svg>'
		};
		const FILES = [
			{name: "linux-live-26.10.iso", mb: 4812, parts: 8, sum: true, secs: 9.5},
			{name: "field-recordings.zip", mb: 812, parts: 4, sum: false, secs: 6, drop: 1},
			{name: "Harbour documentary 1080p [a41c9e02]", files: 1564, parts: 1, secs: 11},
			{name: "survey-2026.tar.zst", mb: 2140, parts: 6, sum: true, secs: 8},
			{name: "handbook.pdf", mb: 18.4, parts: 1, sum: true, secs: 1.6}
		];
		const size = mb => mb >= 1000 ? (mb / 1024).toFixed(2) + " GB" : mb.toFixed(mb < 100 ? 1 : 0) + " MB";
		const rows = FILES.map(f => {
			const el = document.createElement("div");
			el.className = "mgr-row";
			el.innerHTML = `<span class="tx"></span><span class="mgr-prog"><span class="dot"></span><span class="cb">${"<i></i>".repeat(f.parts)}</span><span class="mgr-pct tx"></span></span><span></span><span></span><span></span>`;
			el.firstChild.textContent = f.name;
			list.append(el);
			const [, prog, sz, eta, spd] = el.children;
			return {f, el, prog, dot: prog.children[0], cells: [...prog.children[1].children], pct: prog.children[2], sz, eta, spd};
		});
		const foot = $(".mgr-foot");
		let T, state;
		const reset = () => {
			T = 0;
			state = rows.map(({f}) => ({p: Array(f.parts).fill(0), rate: Array.from({length: f.parts}, (_, i) => .75 + ((i * 37) % 10) / 14), start: -1, end: -1}));
		};
		const draw = () => {
			let running = 0, complete = 0, total = 0;
			rows.forEach((r, i) => {
				const s = state[i], f = r.f, p = s.p.reduce((a, b) => a + b) / f.parts;
				const st = s.end >= 0 ? "done" : s.start < 0 ? "wait" : "run";
				const retry = st === "run" && f.drop !== undefined && s.hold > 0;
				r.prog.className = "mgr-prog st-" + st;
				r.dot.innerHTML = ICON[st === "wait" ? "hold" : st];
				r.cells.forEach((c, k) => { c.style.setProperty("--p", s.p[k]); c.className = retry && k === f.drop ? "retry" : ""; });
				r.pct.textContent = Math.round(p * 100) + "%";
				r.sz.textContent = f.files ? `${Math.round(p * f.files).toLocaleString("en")} of ${f.files.toLocaleString("en")} files` : st === "done" ? size(f.mb) : `${size(p * f.mb)} of ${size(f.mb)}`;
				const left = Math.max(0, Math.ceil((1 - p) * f.secs * 40)), two = n => String(n).padStart(2, "0");
				r.eta.textContent = st === "done" ? (f.sum ? "Verified" : f.files ? "Joined" : "Complete") : st === "wait" ? "Queued" : retry ? "Retrying 1 connection" : `${two(left / 60 | 0)}:${two(left % 60)}`;
				r.eta.className = st === "done" ? "tx-done" : retry ? "tx-hold" : "tx";
				const mbs = st === "run" ? (f.mb || 900) / f.secs / 40 * (retry ? .7 : 1) : 0;
				r.spd.textContent = mbs ? mbs.toFixed(1) + " MB/s" : "";
				total += mbs; running += st === "run"; complete += st === "done";
			});
			foot.firstElementChild.textContent = `${complete} of ${rows.length} completed, ${running} running`;
			foot.lastElementChild.textContent = total ? total.toFixed(1) + " MB/s" : "All done";
		};
		const tick = dt => {
			T += dt;
			let running = state.filter(s => s.start >= 0 && s.end < 0).length;
			state.forEach((s, i) => {
				const f = FILES[i];
				if (s.start < 0 && running < 3 && T > i * .5) { s.start = T; running++; }
				if (s.start < 0 || s.end >= 0) { return; }
				s.p = s.p.map((p, k) => {
					if (k === f.drop && p > .42 && s.hold === undefined) { s.hold = 1.8; }
					if (k === f.drop && s.hold > 0) { s.hold -= dt; return p; }
					return Math.min(1, p + dt * s.rate[k] / f.secs);
				});
				if (s.p.every(p => p === 1)) { s.end = T; }
			});
			if (state.every(s => s.end >= 0 && T - s.end > 3.5)) { reset(); }
		};
		reset();
		if (still) {
			for (let i = 0; i < 80; i++) { tick(.1); }
			draw();
		}
		else {
			let on = false, last = 0;
			const frame = now => {
				if (!on) { return; }
				tick(Math.min(.1, (now - last) / 1000)); last = now;
				draw();
				requestAnimationFrame(frame);
			};
			new IntersectionObserver(([e]) => {
				const was = on;
				on = e.isIntersecting;
				if (on && !was) { last = performance.now(); requestAnimationFrame(frame); }
			}).observe(list);
			draw();
		}
	}
}

/* Situations: each bar plays once when it comes into view, and again when you point at its row */
$$(".case").forEach(c => {
	const play = () => { c.classList.remove("play"); void c.offsetWidth; c.classList.add("play"); };
	seen(c, play, {threshold: .6});
	c.addEventListener("pointerenter", play);
});

/* Numbers count up once */
$$("[data-count]").forEach(el => {
	const to = +el.dataset.count, unit = el.dataset.unit || "", places = (el.dataset.count.split(".")[1] || "").length;
	if (still) { return; }
	seen(el, () => {
		const t0 = performance.now();
		const step = now => {
			const t = Math.min(1, (now - t0) / 1100), v = to * (1 - (1 - t) ** 3);
			el.textContent = (places ? v.toFixed(places) : Math.round(v).toLocaleString("en")) + unit;
			t < 1 && requestAnimationFrame(step);
		};
		requestAnimationFrame(step);
	}, {threshold: .8});
});

/* Before and after */
{
	const ba = $(".ba");
	if (ba) {
		const SHOTS = {
			mgr: {old: ["b_mgr", 1092, 506], now: ["mgr_m", 1100, 540], dark: ["mgrd_m", 1100, 540], alt: "the Download Manager"},
			sel: {old: ["b_sel", 992, 726], now: ["sel_m", 1000, 760], dark: ["seld_m", 1000, 760], alt: "the selection window"},
			prefs: {old: ["b_prefs", 892, 726], now: ["prefs_m", 900, 934], dark: ["prefsd_m", 900, 934], alt: "Preferences"},
			add: {old: ["b_addurl", 590, 381], now: ["addurl_m", 680, 697], dark: ["addurld_m", 680, 697], alt: "Add Downloads"},
			info: {old: ["b_info", 592, 395], now: ["info_m", 640, 564], dark: ["infod_m", 640, 564], alt: "Download Information"}
		};
		const NAMES = {old: "DownThemAll! 3.1.2.146", now: "Encore", dark: "Encore in dark mode"};
		const view = $(".ba-view", ba), stage = $(".ba-stage", ba), wins = $$("[data-win]", ba), looks = $$("[data-look]", ba), cap = $(".ba-cap", ba);
		let win = "mgr", look = "now";
		const show = () => {
			const s = SHOTS[win];
			if (!s[look]) { look = "now"; }
			const [file, w, h] = s[look], [, W, H] = s.now;
			wins.forEach(b => b.setAttribute("aria-pressed", b.dataset.win === win));
			looks.forEach(b => { b.setAttribute("aria-pressed", b.dataset.look === look); b.hidden = !s[b.dataset.look]; });
			const old = $("img:not(.out)", stage), img = new Image(w, h);
			$$(".out", stage).forEach(u => u.remove());
			old.classList.remove("in"); old.classList.add("out");
			img.src = `assets/img/${file}.webp`;
			img.alt = `${NAMES[look]}: ${s.alt}`;
			img.className = "in";
			// the frame is Encore's window; the original keeps its own size inside it
			view.style.maxWidth = W + "px";
			stage.style.aspectRatio = `${W} / ${H}`;
			img.style.width = w / W * 100 + "%";
			stage.append(img);
			img.addEventListener("animationend", () => old.remove(), {once: true});
			still && old.remove();
			cap.textContent = look === "old" ? "DownThemAll! 3.1.2.146 on Firefox Nightly 147, at its own size: its windows were smaller." : "Encore, as it looks on Windows 11.";
		};
		wins.forEach(b => b.addEventListener("click", () => { win = b.dataset.win; show(); }));
		looks.forEach(b => b.addEventListener("click", () => { look = b.dataset.look; show(); }));
		// first time in view: the original, then the new one wipes over it
		if (!still) {
			look = "old"; show();
			seen(view, () => setTimeout(() => { if (look === "old" && win === "mgr") { look = "now"; show(); } }, 1100), {threshold: .7});
		}
	}
}

/* Screenshots open large over the page, not in place of it */
$$("a.zoom").forEach(a => a.addEventListener("click", e => {
	e.preventDefault();
	const box = document.createElement("dialog"), img = new Image();
	box.className = "big";
	img.src = a.href;
	img.alt = $("img", a).alt;
	box.append(img);
	box.addEventListener("click", () => box.close());
	box.addEventListener("close", () => box.remove());
	document.body.append(box);
	box.showModal();
}));

/* Renaming mask demo */
{
	const input = $("#mask");
	if (input) {
		const now = new Date(), two = n => String(n).padStart(2, "0");
		const TAGS = {
			name: "IMG_0412", ext: "jpg", text: "Harbour at dawn", flattext: "Harbour at dawn", title: "Full size", pagetitle: "Lisbon, day three", flatpagetitle: "Lisbon, day three",
			host: "media.example.org", domain: "example.org", subdirs: "albums/2026/harbour", qstring: "", url: "media.example.org/albums/2026/harbour/IMG_0412.jpg",
			refhost: "photos.example.com", refdomain: "example.com", refsubdirs: "trips", refname: "lisbon", refext: "", refqstring: "", refurl: "photos.example.com/trips/lisbon",
			batch: "003", num: "003", idx: "007", y: String(now.getFullYear()), m: two(now.getMonth() + 1), d: two(now.getDate()), hh: two(now.getHours()), mm: two(now.getMinutes()), ss: two(now.getSeconds())
		};
		TAGS.date = `${TAGS.y}${TAGS.m}${TAGS.d}T${TAGS.hh}${TAGS.mm}${TAGS.ss}`;
		const out = $("#mask-out");
		const run = () => {
			const path = input.value.replace(/\*(\w+)\*/g, (all, tag) => tag in TAGS ? TAGS[tag] : all).split(/[\\/]+/).map(s => s.trim()).filter(Boolean).join("\\");
			out.textContent = "D:\\Downloads\\" + (path || "IMG_0412.jpg");
		};
		input.addEventListener("input", run);
		$$(".tags button").forEach(b => b.addEventListener("click", () => {
			if (b.dataset.mask) { input.value = b.dataset.mask; }
			else { input.setRangeText(b.textContent, input.selectionStart, input.selectionEnd, "end"); }
			input.focus(); run();
		}));
		run();
	}
}

/* Compare: which version do you use? */
{
	const picks = $$("[data-pick]");
	if (picks.length) {
		const set = v => {
			document.body.dataset.from = v;
			picks.forEach(b => b.setAttribute("aria-pressed", b.dataset.pick === v));
		};
		picks.forEach(b => b.addEventListener("click", () => { set(b.dataset.pick); history.replaceState(null, "", b.dataset.pick === "all" ? location.pathname : "#from" + b.dataset.pick); }));
		const m = /^#from([34])$/.exec(location.hash);
		set(m ? m[1] : matchMedia("(max-width: 640px)").matches ? "3" : "all");
		$("#diff").addEventListener("change", e => { document.body.dataset.diff = e.target.checked ? 1 : 0; });
	}
}

/* Under the hood: find a change */
{
	const find = $("#find");
	if (find) {
		const items = $$(".rows li"), count = $("#found"), total = items.length;
		const run = () => {
			const words = find.value.toLowerCase().split(/\s+/).filter(Boolean);
			let n = 0;
			items.forEach(li => { const hit = words.every(w => li.textContent.toLowerCase().includes(w)); li.hidden = !hit; n += hit; });
			$$(".grp").forEach(g => { g.hidden = !$("li:not([hidden])", g); });
			$$(".chg").forEach(s => { s.hidden = !$("li:not([hidden])", s); });
			count.textContent = words.length ? `${n} of ${total} changes match` : `${total} changes`;
		};
		find.addEventListener("input", run);
		run();
	}
}
