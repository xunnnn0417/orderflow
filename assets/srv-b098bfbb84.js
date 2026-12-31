// cfd60src/web/shim/buffer.mjs
var e = new TextEncoder(), t = new TextDecoder(), n = new TextDecoder("latin1"), r = class r extends Uint8Array {
	static from(t) {
		if (typeof t == "string" && (t = e.encode(t)), t instanceof ArrayBuffer) return new r(t);
		if (ArrayBuffer.isView(t)) return new r(t.buffer, t.byteOffset, t.byteLength);
		let n = new r(t.length);
		return n.set(t), n;
	}
	toString(e) {
		return (e === "latin1" ? n : t).decode(this);
	}
	readUInt16LE(e) {
		return this[e] | this[e + 1] << 8;
	}
	readUInt32LE(e) {
		return (this[e] | this[e + 1] << 8 | this[e + 2] << 16 | this[e + 3] << 24) >>> 0;
	}
	lastIndexOf(e, ...t) {
		if (typeof e == "number") return super.lastIndexOf(e, ...t);
		for (let t = this.length - e.length; t >= 0; t--) {
			let n = 0;
			for (; n < e.length && this[t + n] === e[n];) n++;
			if (n === e.length) return t;
		}
		return -1;
	}
};
globalThis.Buffer ??= r, globalThis.process ??= { pid: 1 };
// cfd60src/web/shim/fs.mjs
var i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Set(), o = null, s = 0, c = () => !0, l = Promise.resolve(), u = (e) => String(e).replace(/\\/g, "/").replace(/\/+/g, "/").replace(/\/$/, ""), d = (e) => Object.assign(/* @__PURE__ */ Error(`ENOENT: ${e}`), { code: "ENOENT" }), f = (e) => {
	let t = i.get(u(e));
	if (!t) throw d(e);
	return t;
}, p = (e) => {
	/\.tmp$/.test(e) || (a.add(e), s ||= setTimeout(() => void ce(), 1500));
}, m = (e) => {
	if (e = u(e), i.has(e)) return !0;
	for (let t of i.keys()) if (t.startsWith(`${e}/`)) return !0;
	return !1;
}, h = (e, t) => {
	let n = f(e).b;
	return t ? n.toString() : n;
}, g = (e, t) => {
	e = u(e), i.set(e, {
		b: r.from(t),
		at: Date.now()
	}), p(e);
}, _ = (e) => {
	let t = f(e);
	return {
		size: t.b.length,
		mtimeMs: t.at
	};
}, v = (e, t) => {
	e = u(e), t = u(t);
	let n = f(e);
	i.delete(e), i.set(t, n), p(e), p(t);
}, y = (e) => {
	e = u(e), f(e), i.delete(e), p(e);
}, b = (e) => {
	e = `${u(e)}/`;
	let t = /* @__PURE__ */ new Set();
	for (let n of i.keys()) n.startsWith(e) && t.add(n.slice(e.length).split("/")[0]);
	return [...t];
}, ee = /* @__PURE__ */ new Map(), te = 3, ne = (e) => (ee.set(++te, [u(e), []]), te), re = (e, t, n = 0) => {
	let r = t.subarray(n);
	return ee.get(e)[1].push(r), r.length;
}, ie = (e) => {
	let [t, n] = ee.get(e);
	ee.delete(e);
	let a = n[0] ?? new r(0);
	if (n.length > 1) {
		a = new r(n.reduce((e, t) => e + t.length, 0));
		let e = 0;
		for (let t of n) a.set(t, e), e += t.length;
	}
	i.set(t, {
		b: a,
		at: Date.now()
	}), p(t);
}, ae = (e) => new Promise((t, n) => {
	e.onsuccess = () => t(e.result), e.onerror = () => n(e.error);
});
async function oe() {
	return o ??= await new Promise((e, t) => {
		let n = indexedDB.open("orderflow-data", 1);
		n.onupgradeneeded = () => n.result.createObjectStore("files"), n.onsuccess = () => e(n.result), n.onerror = () => t(n.error), n.onblocked = () => t(/* @__PURE__ */ Error("blocked"));
	}).catch(() => !1);
}
async function x(e) {
	e = u(e);
	let t = await oe();
	if (!t) return 0;
	let n = 0;
	try {
		let a = t.transaction("files").objectStore("files"), o = IDBKeyRange.bound(`${e}/`, `${e}/￿`), [s, c] = await Promise.all([ae(a.getAllKeys(o)), ae(a.getAll(o))]);
		s.forEach((e, t) => {
			i.has(e) || (i.set(e, {
				b: r.from(c[t].b),
				at: c[t].at
			}), n++);
		});
	} catch {}
	return n;
}
function se(e) {
	e = `${u(e)}/`;
	for (let t of [...i.keys()]) t.startsWith(e) && !a.has(t) && i.delete(t);
}
function ce() {
	return clearTimeout(s), s = 0, l = l.then(async () => {
		if (!a.size || !c()) return;
		let e = await oe();
		if (!e) {
			a.clear();
			return;
		}
		let t = [...a];
		a.clear();
		try {
			let n = e.transaction("files", "readwrite"), r = n.objectStore("files");
			for (let e of t) {
				let t = i.get(e);
				t ? r.put({
					b: t.b.buffer.byteLength === t.b.length ? t.b.buffer : t.b.slice().buffer,
					at: t.at
				}, e) : r.delete(e);
			}
			await new Promise((e, t) => {
				n.oncomplete = e, n.onerror = n.onabort = () => t(n.error);
			});
		} catch {}
	});
}
var le = (e) => {
	c = e;
}, ue = () => [...i.values()].reduce((e, t) => e + t.b.length, 0);
async function de(e = 8) {
	let t = await oe();
	if (t) try {
		let n = t.transaction("files", "readwrite").objectStore("files"), r = (/* @__PURE__ */ new Date(Date.now() - e * 864e5)).toISOString().slice(0, 10).replace(/-/g, "");
		for (let e of await ae(n.getAllKeys())) {
			let t = /_(\d{8})\.json/.exec(e);
			t && t[1] < r && n.delete(e);
		}
	} catch {}
}
// cfd60src/web/shim/path.mjs
var S = (...e) => e.filter(Boolean).join("/").replace(/\/+/g, "/");
async function* et(e, t = "deflate-raw") {
	let n = new Blob([e]).stream().pipeThrough(new DecompressionStream(t)).getReader();
	for (;;) {
		let { done: e, value: t } = await n.read();
		if (e) return;
		yield r.from(t);
	}
}
var tt = () => {
	let e;
	return {
		end(t) {
			e = t;
		},
		[Symbol.asyncIterator]: () => et(e)
	};
}, nt = (e) => e, rt = (e) => e, it = "https://fapi.binance.com/fapi/v1/aggTrades", at = "https://data.binance.vision/data/futures/um/daily/aggTrades", ot = (e) => `wss://fstream.binance.com/market/ws/${e.toLowerCase()}@aggTrade`, C = 36e5, w = 864e5, st = new Intl.DateTimeFormat("en-US", {
	timeZone: "America/New_York",
	hourCycle: "h23",
	year: "numeric",
	month: "numeric",
	day: "numeric",
	hour: "numeric",
	minute: "numeric"
}), ct = NaN, lt = 0, ut = (e) => {
	let t = Math.floor(e / C);
	if (t !== ct) {
		let e = Object.fromEntries(st.formatToParts(t * C).map((e) => [e.type, Number(e.value)]));
		lt = Date.UTC(e.year, e.month - 1, e.day, e.hour, e.minute) - t * C, ct = t;
	}
	return e + lt;
}, dt = (e) => {
	let t = e % 19, n = Math.floor(e / 100), r = e % 100, i = (19 * t + n - (n >> 2) - Math.floor((n - Math.floor((n + 8) / 25) + 1) / 3) + 15) % 30, a = (32 + n % 4 * 2 + 2 * (r >> 2) - i - r % 4) % 7, o = Math.floor((t + 11 * i + 22 * a) / 451), s = i + a - 7 * o + 114;
	return (/* @__PURE__ */ new Date(Date.UTC(e, Math.floor(s / 31) - 1, s % 31 + 1) - 2 * w)).toISOString().slice(0, 10);
}, en = (e) => {
	let t = new Date(e + 6 * C), n = t.getUTCFullYear(), r = t.toISOString().slice(5, 10), i = t.getUTCDay();
	return r === "12-25" || r === "01-01" || i === 1 && (r === "12-26" || r === "01-02") || i === 5 && r === "12-24" || r === "12-24" && e % w >= 13.75 * C && e % w < 17 * C || i === 5 && (t.getUTCMonth() === 2 || t.getUTCMonth() === 3) && t.toISOString().slice(0, 10) === dt(n);
}, tn = NaN, nn = "";
function T(e) {
	let t = Math.floor(e / 6e4);
	if (t === tn) return nn;
	let n = ut(e), r = Math.floor(n / C) % 24, i = new Date(n).getUTCDay(), a = i === 6 ? !1 : i === 0 ? r >= 18 : i === 5 ? r < 17 : r !== 17;
	return tn = t, nn = a && !en(n) ? new Date(n + 6 * C).toISOString().slice(0, 10).replace(/-/g, "") : "";
}
function E(e) {
	let t = Date.UTC(+e.slice(0, 4), e.slice(4, 6) - 1, +e.slice(6, 8)) - 6 * C;
	return ut(t + 5 * C), t - lt;
}
var rn = () => ({
	t: [],
	p: [],
	q: [],
	s: []
}), an = {
	sym: "XAUUSDT",
	file: "XAU",
	unit: "oz",
	scale: 10,
	qd: 3,
	small: 10,
	loose: !1,
	day: (e) => T(e),
	open: (e) => E(e),
	live: "Binance 黃金即時（真實成交）",
	rest: "Binance 已接上・期貨休市中，這段時間的成交不收，開盤自動繼續"
};
function on(e, { small: t, qd: n }) {
	let r = 10 ** n, i = (e) => Math.round(e * r) / r, a = /* @__PURE__ */ new Map(), o = NaN, s = 0, c = null, l = () => {
		if (!c || c.k === e.t.length - 1) {
			c = null;
			return;
		}
		let { k: t, ms: n, q: r } = c;
		if (c = null, t === s) {
			let a = e.p[t], o = e.s[t];
			e.q[t] = i(e.q[t] - r), e.t.push(n), e.p.push(a), e.q.push(r), e.s.push(o);
		} else {
			let r = [
				e.p,
				e.q,
				e.s
			].map((e) => e.splice(t, 1)[0]);
			e.t.splice(t, 1), e.t.push(n), e.p.push(r[0]), e.q.push(r[1]), e.s.push(r[2]);
		}
	};
	return {
		end: l,
		big() {
			c = null;
		},
		sec(t) {
			t !== o && (l(), o = t, a.clear(), s = e.t.length);
		},
		put(n, r, o, s, l) {
			s = i(s);
			let u = a.get(r);
			u !== void 0 && i(e.q[u] + s) < t ? (e.q[u] = i(e.q[u] + s), c = {
				k: u,
				ms: n,
				q: s
			}) : (a.set(r, e.t.length), c = {
				k: e.t.length,
				ms: n,
				q: s
			}, e.t.push(n), e.p.push(o), e.q.push(s), e.s.push(l));
		}
	};
}
function sn(e, t = an) {
	let { scale: n, qd: r, small: i, loose: a } = t, o = rn(), s = 10 ** r, c = (e) => Math.round(e * s) / s, l = a ? on(o, t) : null, u = NaN, d = NaN, f = [-1, -1];
	for (let t = 0, r; t < e.length; t = r) {
		let [, s, , , p] = e[t], m = [];
		for (r = t; r < e.length && e[r][1] === s && e[r][4] === p; r++) {
			let t = Math.round(e[r][2] * n);
			m.length && m[m.length - 1][0] === t ? m[m.length - 1][1] += e[r][3] : m.push([t, e[r][3]]);
		}
		let h = Math.floor(s / 1e3), g = +(p > 0);
		if (a) {
			if (l.sec(h), m.reduce((e, t) => e + t[1], 0) < i) {
				for (let [e, t] of m) l.put(s, e * 2 + g, e / n, t, p);
				continue;
			}
			m.forEach(([e, t], r) => {
				o.t.push(s), o.p.push(e / n), o.q.push(c(t)), o.s.push(r ? p * 2 : p);
			}), l.big();
		} else {
			if ((h !== u || m[0][0] !== d) && (u = h, f[0] = f[1] = -1), m.length === 1 && m[0][1] < i) {
				let e = f[g];
				if (d = m[0][0], e >= 0 && o.q[e] + m[0][1] < i) {
					o.q[e] = c(o.q[e] + m[0][1]);
					continue;
				}
				f[g] = o.t.length;
			} else f[0] = f[1] = -1, d = m[m.length - 1][0];
			m.forEach(([e, t], r) => {
				o.t.push(s), o.p.push(e / n), o.q.push(c(t)), o.s.push(r ? p * 2 : p);
			});
		}
	}
	return l?.end(), o;
}
function cn(e) {
	let t = e.lastIndexOf(Buffer.from([
		80,
		75,
		5,
		6
	]));
	if (t < 0) throw Error("壞檔");
	let n = e.readUInt32LE(t + 16), r = e.readUInt32LE(n + 20), i = e.readUInt32LE(n + 42), a = i + 30 + e.readUInt16LE(i + 26) + e.readUInt16LE(i + 28);
	return [
		e.readUInt16LE(n + 10) !== 0,
		e.subarray(a, a + r),
		e.readUInt32LE(n + 24),
		e.readUInt32LE(n + 16)
	];
}
function ln(e) {
	let [t, n] = cn(e);
	return t ? nt(n) : n;
}
var un = (e) => new Date(e).toISOString().slice(0, 10), D = (e) => new Promise((t) => setTimeout(t, e)), dn = (e, t) => {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = n + r >> 1;
		e[i] < t ? n = i + 1 : r = i;
	}
	return n;
}, er = class e {
	static id = "binance";
	static label = "Binance 黃金";
	static traits = {
		sideInferred: !1,
		sameOrderFlag: !0,
		public: !0
	};
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Set();
	#n = 0;
	#r = 0;
	#i = 0;
	#a = null;
	#o = [];
	#s = !1;
	#c = 0;
	#l = 0;
	#u = /* @__PURE__ */ new Set();
	#d = 0;
	#f = 0;
	#p = 0;
	#m = 0;
	#h = /* @__PURE__ */ new Set();
	#g = /* @__PURE__ */ new Map();
	#_ = !1;
	#v = !1;
	#y = 0;
	boot = Date.now().toString(36);
	#b = {
		state: "idle",
		msg: ""
	};
	constructor(e, { keepDays: t = 4, fetcher: n = fetch, Socket: r = globalThis.WebSocket, now: i = Date.now, always: a = !1, idleMs: o = 6e5, mkt: s = an, ws: c = ot(s.sym), sink: l = null, begin: u = null, gate: d = null } = {}) {
		Object.assign(this, {
			dir: e,
			keepDays: t,
			fetcher: n,
			Socket: r,
			now: i,
			always: a,
			idleMs: o,
			mkt: s,
			wsUrl: c,
			sink: l,
			begin: u,
			gate: d
		});
	}
	get running() {
		return this.#i > 0;
	}
	status() {
		return {
			...this.#b,
			lastId: this.#n,
			lastMs: this.#r
		};
	}
	#x(e) {
		return S(this.dir, `${this.mkt.file}_trades_${e}.json`);
	}
	#S() {
		let e = "", t = this.now(), n = [];
		for (; n.length <= this.keepDays;) {
			let r = this.mkt.day(t);
			r && r !== e && (e = r, n.unshift(r)), t -= C;
		}
		return n;
	}
	#C() {
		return [.../* @__PURE__ */ new Set([...this.#h, ...[...this.#e].filter(([, e]) => e.t.length).map(([e]) => e)])].sort();
	}
	files() {
		this.#T();
		let e = this.#S();
		return this.#C().filter((t) => e.includes(t)).map((e) => ({
			name: `${this.mkt.file}_trades_${e}.json`,
			url: `/api/ref/${this.mkt.file}_trades_${e}.json?v=${this.#e.get(e)?.lastId ?? this.#g.get(e)?.lastId ?? 0}${(this.#e.get(e) ?? this.#g.get(e))?.holes ? "h" : ""}`,
			bytes: m(this.#x(e)) ? _(this.#x(e)).size : 0
		}));
	}
	body(e) {
		let t = this.#e.get(e);
		return t?.t.length ? Buffer.from(this.#w(t)) : this.#h.has(e) && m(this.#x(e)) ? h(this.#x(e)) : null;
	}
	saved() {
		return this.#T(), this.#O(), this.files().filter((e) => e.bytes > 0);
	}
	#w(e) {
		let t = 0;
		return JSON.stringify({
			source: `Binance ${this.mkt.sym} aggTrades`,
			unit: this.mkt.unit,
			priceScale: this.mkt.scale,
			events: 1,
			firstId: e.firstId,
			lastId: e.lastId,
			lastMs: e.lastMs,
			done: !!e.done,
			holes: +!!e.holes,
			t: e.t.map((e) => {
				let n = e - t;
				return t = e, n;
			}),
			p: e.p.map((e) => Math.round(e * this.mkt.scale)),
			q: e.q,
			s: e.s
		});
	}
	#T() {
		if (this.#_ || (this.#_ = !0, this.sink)) return;
		let e = this.#S(), t = /* @__PURE__ */ new Map();
		for (let n of e) {
			if (!m(this.#x(n))) continue;
			let e = this.#E(n);
			if (e) t.set(n, e), this.#g.set(n, {
				lastId: e.lastId,
				holes: e.holes,
				done: e.done
			});
			else try {
				v(this.#x(n), `${this.#x(n)}.bad-${this.now()}`);
			} catch {}
		}
		let n = [...t.keys()].pop();
		for (let r of e) {
			let e = t.get(r);
			if (!e || e.holes || !e.done && r !== n || (this.#h.add(r), this.#e.set(r, e), this.#n = e.lastId, this.#r = e.lastMs, this.#m = e.t[e.t.length - 1], r === n)) break;
		}
		let r = [...this.#e.keys()].slice(-2);
		for (let e of [...this.#e.keys()]) r.includes(e) || this.#e.delete(e);
	}
	#E(e) {
		try {
			let t = JSON.parse(h(this.#x(e), "utf8")), n = t.t.length;
			if (!n || t.p.length !== n || t.q.length !== n || t.s.length !== n || !(t.lastId > 0)) return null;
			let r = 0;
			return {
				t: t.t.map((e) => r += e),
				p: t.p.map((e) => e / this.mkt.scale),
				q: t.q,
				s: t.s,
				firstId: t.firstId,
				lastId: t.lastId,
				lastMs: t.lastMs,
				done: t.done === !0,
				holes: +!!t.holes
			};
		} catch {
			return null;
		}
	}
	#D(e) {
		let t = this.#e.get(e);
		return t || (t = {
			...rn(),
			firstId: 0,
			lastId: 0,
			lastMs: 0,
			done: !1,
			holes: 0
		}, this.#e.set(e, t)), t;
	}
	#O() {
		if (!this.#u.size) return;
		this.dir;
		for (let e of [...this.#u]) {
			let t = this.#e.get(e);
			if (!t?.t.length) {
				this.#u.delete(e);
				continue;
			}
			let n = this.#g.get(e), r = !!n?.done && !n.holes;
			if (n && (r ? t.holes || n.lastId > t.lastId : n.lastId > t.lastId && !t.done)) {
				t.done && (this.#u.delete(e), this.#h.add(e));
				continue;
			}
			let i = this.#x(e), a = `${i}.${process.pid}.tmp`;
			try {
				g(a, this.#w(t)), v(a, i), this.#u.delete(e), this.#h.add(e), this.#g.set(e, {
					lastId: t.lastId,
					holes: t.holes,
					done: t.done
				});
			} catch {
				try {
					y(a);
				} catch {}
			}
		}
		let e = [...this.#e.keys()].sort().slice(-2);
		for (let t of this.#e.keys()) !e.includes(t) && !this.#u.has(t) && this.#e.delete(t);
	}
	#k(e, t = !0) {
		let n = 0;
		for (; n < e.length && e[n][0] <= this.#n;) n++;
		if (n >= e.length) return;
		for (let t = n, r = this.#m + 1; t < e.length; t++) {
			if (e[t][1] < r) {
				let n = this.mkt.day(e[t][1]);
				n !== this.mkt.day(r) && (e[t][5] = n), e[t][1] = r;
			}
			r = e[t][1];
		}
		this.#m = e[e.length - 1][1];
		let r = this.#v;
		if (this.#v = !1, r) for (let [e, t] of this.#e) !t.done && t.t.length && (t.holes = 1, this.#u.add(e));
		for (let i = n, a; i < e.length; i = a) {
			let n = (e) => e[5] ?? this.mkt.day(e[1]), o = n(e[i]);
			for (a = i + 1; a < e.length && n(e[a]) === o;) a++;
			if (this.sink) {
				this.sink(o, sn(e.slice(i, a), this.mkt), e[i][0], e[a - 1][0], e[a - 1][1]);
				continue;
			}
			for (let [e, t] of this.#e) !t.done && e !== o && t.t.length && (t.done = !0, this.#u.add(e));
			if (!o) continue;
			let s = this.#D(o), c = sn(e.slice(i, a), this.mkt);
			s.firstId || (s.firstId = e[i][0], r && (s.holes = 1));
			let l = s.t.length - 1;
			l >= 0 && c.t[0] === s.t[l] && Math.sign(c.s[0]) === Math.sign(s.s[l]) && (c.s[0] = Math.sign(c.s[0]) * 2);
			for (let e = 0; e < c.t.length; e++) s.t.push(c.t[e]), s.p.push(c.p[e]), s.q.push(c.q[e]), s.s.push(c.s[e]);
			if (s.lastId = e[a - 1][0], s.lastMs = e[a - 1][1], this.#u.add(o), t) for (let e = 0, t; e < c.t.length; e = t) {
				for (t = Math.min(c.t.length, e + 2e4); t < c.t.length && c.t[t] === c.t[t - 1];) t++;
				let n = {
					t: c.t.slice(e, t),
					p: c.p.slice(e, t),
					q: c.q.slice(e, t),
					s: c.s.slice(e, t)
				};
				for (let e of this.#t) e.send("trades", n);
			}
		}
		this.#n = e[e.length - 1][0], this.#r = Math.max(this.#r, e[e.length - 1][1]);
	}
	#A(e, t) {
		this.#b = {
			state: e,
			msg: t
		};
		for (let n of this.#t) n.send("status", {
			state: e,
			msg: t,
			source: "binance",
			boot: this.boot
		});
	}
	get(e, t = {}) {
		return this.#j(e, this.#i, t.tries ?? 4, t);
	}
	async #j(e, t, n = 4, { bg: r = !1, ms: i = 3e4, max: a = 1e400 } = {}) {
		for (let o = 0;; o++) {
			if (!t || t !== this.#i) throw Error("stopped");
			try {
				this.gate && !e.startsWith("https://data.binance.vision/data/futures/um/daily/aggTrades") && await this.gate.take(r, () => t === this.#i);
				let n = !e.startsWith(at), s;
				if (this.gate && n) for (; this.gate.full();) {
					if (t !== this.#i) throw Error("stopped");
					await D(100);
				}
				n && this.gate?.sent();
				try {
					s = await this.fetcher(e, { signal: AbortSignal.timeout(i) });
				} finally {
					n && this.gate?.back(Number(s?.headers.get("x-mbx-used-weight-1m")) || 0);
				}
				if (Number(s.headers.get("content-length")) > a) throw await s.body?.cancel?.(), Error("檔案太大");
				if (s.status === 429 || s.status === 418) {
					let e = Math.min(7200, Number(s.headers.get("retry-after")) || (s.status === 418 ? 300 : 30));
					this.gate?.block(e * 1e3), e >= 60 && !r && this.#A("connecting", `Binance 要求先停一下，${Math.ceil(e / 60)} 分鐘後自動再接…`);
					for (let n = this.now() + e * 1e3; this.now() < n && t === this.#i;) await D(Math.min(1e3, Math.max(1, n - this.now())));
					o--;
					continue;
				}
				if (!s.ok && s.status !== 404 && s.status !== 400) throw Error(`HTTP ${s.status}`);
				let c = Buffer.from(await s.arrayBuffer()), l = Number(s.headers.get("x-mbx-used-weight-1m"));
				if (this.gate ? l > 1500 && this.gate.block(61e3 - this.now() % 6e4, l <= 2200) : l > 1900 && await D(61e3 - this.now() % 6e4), t !== this.#i) throw Error("stopped");
				return {
					status: s.status,
					body: c,
					json: () => JSON.parse(c.toString())
				};
			} catch (e) {
				if (t !== this.#i || o >= n - 1) throw e;
				await D(1e3 * 2 ** o);
			}
		}
	}
	static row = (e) => [
		e.a,
		e.T,
		Number(e.p),
		Number(e.q),
		e.m ? -1 : 1
	];
	async #M(t, n = 1e400, r) {
		let i = this.#r;
		for (; t === this.#i && this.#n < n;) {
			let a = Number.isFinite(n) ? Math.min(4, Math.ceil((n - this.#n) / 1e3)) : 4, o = this.#n + 1, s = await Promise.all(Array.from({ length: a }, async (n, r) => {
				let i = await this.#j(`${it}?symbol=${this.mkt.sym}&limit=1000&fromId=${o + r * 1e3}`, t), a = i.json();
				if (a?.code === -4166) throw Object.assign(/* @__PURE__ */ Error("太舊"), { old: !0 });
				if (!Array.isArray(a)) throw Error(a?.msg ?? `HTTP ${i.status}`);
				return a.map(e.row);
			})), c = s.flat().filter((e) => e[0] <= n), l = 0;
			for (; l < c.length && c[l][0] === o + l;) l++;
			if (c = c.slice(0, l), !c.length) return;
			let u = !s.some((e) => e.length < 1e3);
			if (u && l > 1) {
				let e = c[l - 1][1], t = l;
				for (; t > 1 && c[t - 1][1] === e;) t--;
				c[t - 1][1] !== e && (c = c.slice(0, t));
			}
			if (this.#k(c), r?.(Math.min(99, Math.round((this.#r - i) / Math.max(1, this.now() - i) * 100))), !u) return;
		}
	}
	async #N(t) {
		if (this.begin) {
			let e = await this.begin();
			if (t !== this.#i) return;
			this.#n = e.id, this.#r = e.ms, this.#m = e.last, await this.#M(t, 1e400, this.#P());
			return;
		}
		this.#T();
		let n = this.mkt.open(this.#S()[0]);
		for (this.#r < n && (this.#n && this.#F(), this.#e.clear(), this.#h.clear(), this.#u.clear(), this.#n = 0, this.#m = 0, this.#r = n); t === this.#i && un(this.#r + 1) < un(this.now());) {
			let e = un(this.#r + 1), n = this.#r, r;
			this.#A("connecting", `補前幾天的成交：${Number(e.slice(5, 7))}/${Number(e.slice(8))}…`);
			try {
				r = await this.#j(`${at}/${this.mkt.sym}/${this.mkt.sym}-aggTrades-${e}.zip`, t, 2);
			} catch (e) {
				if (t !== this.#i) throw e;
				if (this.#r >= this.now() - 47 * C) break;
				if (!await this.#j(`https://fapi.binance.com/fapi/v1/aggTrades?symbol=${this.mkt.sym}&limit=1`, t, 1).then((e) => e.status === 200, () => !1) || ++this.#y < 3) throw e;
				r = { status: 404 };
			}
			if (r.status === 200 && (this.#y = 0), r.status !== 200) {
				if (Date.parse(e) + w < this.now() - 47 * C) {
					this.#v = !0, this.#r = Date.parse(e) + w - 1;
					continue;
				}
				break;
			}
			let i = ln(r.body).toString(), a = [];
			for (let e of i.split("\n")) {
				let t = e.split(",");
				if (!(Number(t[0]) > this.#n) || !(Number(t[1]) > 0)) continue;
				let r = Number(t[5]);
				!this.#n && r < n || a.push([
					Number(t[0]),
					r,
					Number(t[1]),
					Number(t[2]),
					t[6].trim().toLowerCase() === "true" ? -1 : 1
				]);
			}
			this.#k(a), this.#r = Math.max(this.#r, Date.parse(e) + w - 1), this.#O(), await D(5);
		}
		if (!this.#n) {
			let n = Math.max(this.#r, this.now() - 47 * C);
			n > this.#r && (this.#v = !0);
			let r = (await this.#j(`${it}?symbol=${this.mkt.sym}&limit=1000&startTime=${n}`, t)).json();
			if (!Array.isArray(r) || !r.length) throw Error(r?.msg ?? "沒有成交");
			this.#k(r.map(e.row));
		}
		let r = this.#P(), i = () => this.#M(t, 1e400, r);
		try {
			await i();
		} catch (n) {
			if (!n.old) throw n;
			let r = (await this.#j(`${it}?symbol=${this.mkt.sym}&limit=1000&startTime=${this.now() - 47 * C}`, t)).json();
			if (!Array.isArray(r) || !r.length) throw n;
			this.#v = !0, this.#k(r.map(e.row)), await i();
		}
		this.#O(), this.#I();
	}
	#P() {
		let e = 0;
		return (t) => {
			t !== e && this.now() - this.#d > 1e3 && (e = t, this.#d = this.now(), this.#A("connecting", `補到現在的成交… ${t}%`));
		};
	}
	#F() {
		this.boot = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
	}
	#I() {
		let e = !1;
		for (let t of this.#S()) {
			let n = this.#g.get(t), r = this.#e.get(t);
			!n?.done || n.holes || (r ? !r.holes : this.#h.has(t)) || (this.#e.delete(t), this.#u.delete(t), this.#h.add(t), e = !0);
		}
		e && this.#F();
	}
	start() {
		clearTimeout(this.#p), this.#i || (this.#i = Date.now() + Math.random(), this.#f = 0, this.#L(this.#i), this.#c = setInterval(() => this.#O(), 6e4), this.#c.unref?.());
	}
	async #L(e) {
		for (; e === this.#i;) {
			try {
				if (this.#o = [], this.#s = !0, this.#f || this.#A("connecting", "連線中…"), await this.#N(e), e !== this.#i) return;
				await this.#B(e);
			} catch {}
			if (e !== this.#i) return;
			this.#O(), this.#f++;
			let t = [
				1,
				2,
				5,
				10,
				20,
				30
			][Math.min(this.#f - 1, 5)];
			this.#A("connecting", `連不上 Binance，${t} 秒後重連（第 ${this.#f} 次）…`), await D(t * 1e3);
		}
	}
	#R() {
		let e = this.#C(), t = this.#S().filter((t, n, r) => !e.includes(t) && n < r.length - 1 || this.#e.get(t)?.holes || this.#g.get(t)?.holes);
		return t.length ? `・${t.map((e) => `${+e.slice(4, 6)}/${+e.slice(6)}`).join("、")} 有一段補不到，重開程式會再試` : "";
	}
	#z() {
		return `${this.mkt.day(this.now()) ? this.mkt.live : this.mkt.rest}${this.sink ? "" : this.#R()}`;
	}
	#B(t) {
		return new Promise((n) => {
			let r = 0, i = this.#a = new this.Socket(this.wsUrl), a = this.now(), o = a, s = !1, c = 0, l = () => {
				if (!s) {
					s = !0, clearInterval(r), u();
					try {
						i.close();
					} catch {}
					this.#a === i && (this.#a = null), n();
				}
			}, u = () => {
				if (this.#s || !this.#o.length || t !== this.#i) return;
				let e = this.#o, n = 0;
				for (; n < e.length && e[n][0] <= this.#n;) n++;
				let r = n;
				for (; r < e.length && e[r][0] === this.#n + 1 + (r - n);) r++;
				let i = r < e.length && !s;
				if (r > n && (s || r > c || r < e.length)) {
					let t = e[r - 1][1];
					for (; r > n && e[r - 1][1] === t;) r--;
				}
				r > n && this.#k(e.slice(n, r)), this.#o = e.slice(r), c = this.#o.length, i && d(this.#o[this.#o.length - 1][0]);
			}, d = async (e) => {
				this.#s = !0;
				try {
					for (; t === this.#i && !s && this.#n < e;) {
						let n = this.#n;
						if (await this.#M(t, e), this.#n === n && await D(500), this.now() - a > 6e4) throw Error("補不到");
					}
					this.#s = !1;
				} catch {
					this.#s = !1, l();
				}
			};
			i.onmessage = (n) => {
				let r;
				try {
					r = JSON.parse(n.data), r = r.data ?? r;
				} catch {
					return;
				}
				if (a = this.now(), r.e !== "aggTrade") return;
				o = a;
				let i = !this.#o.length && this.#b.state !== "live";
				this.#o.push(e.row(r)), i && d(r.a - 1).then(() => {
					s || t !== this.#i || (this.#f = 0, u(), this.#A("live", this.#z()));
				});
			}, i.onerror = l, i.onclose = l, this.#A("connecting", this.#f ? `重連中…（第 ${this.#f} 次）` : "接上即時…"), r = this.#l = setInterval(() => {
				if (t !== this.#i) return l();
				u(), this.#b.state === "live" && this.#b.msg !== this.#z() && this.#A("live", this.#z()), (this.now() - a > 6e4 || this.now() - o > 3e5) && l();
			}, 250);
		});
	}
	attach(e, { from: t, after: n } = {}) {
		clearTimeout(this.#p), this.start();
		let r = Number.isFinite(t) ? t : Number.isFinite(n) ? n + 1 : this.now() - w;
		this.#T();
		for (let t of this.#C()) {
			let n = this.#e.get(t);
			if (this.mkt.open(t) + w < r) continue;
			let i = n ?? this.#E(t);
			if (i) for (let t = dn(i.t, r), n; t < i.t.length; t = n) {
				for (n = Math.min(i.t.length, t + 2e4); n < i.t.length && i.t[n] === i.t[n - 1];) n++;
				e.send("trades", {
					t: i.t.slice(t, n),
					p: i.p.slice(t, n),
					q: i.q.slice(t, n),
					s: i.s.slice(t, n)
				});
			}
		}
		return e.send("status", {
			...this.#b,
			state: this.#b.state === "idle" ? "connecting" : this.#b.state,
			source: "binance",
			boot: this.boot
		}), this.#t.add(e), () => {
			this.#t.delete(e), !this.#t.size && !this.always && (this.#p = setTimeout(() => this.stop(), this.idleMs), this.#p.unref?.());
		};
	}
	stop() {
		clearTimeout(this.#p), clearInterval(this.#c), clearInterval(this.#l), this.#i = 0;
		try {
			this.#a?.close();
		} catch {}
		this.#a = null, this.#O(), this.#b = {
			state: "idle",
			msg: ""
		}, this.#e.clear(), this.#h.clear(), this.#g.clear(), this.#u.clear(), this.#_ = !1, this.#n = this.#r = this.#m = 0;
		for (let e of this.#t) e.end?.();
		this.#t.clear();
	}
}, tr = "https://api.coinbase.com/api/v3/brokerage/market/products", nr = "https://forex-data-feed.swissquote.com/", rr = "https://public.bybit.com/", ir = "https://fapi.binance.com/", O = (e, t = 200) => new Response(JSON.stringify(e), {
	status: t,
	headers: { "content-type": "application/json" }
}), ar = async (e) => {
	let t = [];
	for await (let n of e) t.push(n);
	return new Uint8Array(await new Blob(t).arrayBuffer());
};
function or(e) {
	let t = new Uint8Array(30 + e.length + 68), n = new DataView(t.buffer), r = 30 + e.length, i = r + 46;
	return t.set(e, 30), n.setUint32(r + 20, e.length, !0), n.setUint32(r + 24, e.length, !0), n.setUint32(i, 0x6054b50, !0), n.setUint32(i + 16, r, !0), t;
}
var sr = class {
	constructor({ edge: e = "", onLimit: t = () => {} } = {}) {
		Object.assign(this, {
			edge: e,
			onLimit: t
		}), this.bad = 0;
	}
	fetch = async (e, { signal: t } = {}) => {
		if ((e = String(e)).startsWith(tr)) return this.edge ? fetch(`${this.edge}cb${e.slice(57)}`, { signal: t }) : this.#n(new URL(e));
		if (e.startsWith(nr)) return this.edge ? fetch(`${this.edge}sq`, { signal: t }) : this.#e(t);
		if (e.startsWith(rr)) {
			if (!this.edge) return new Response(null, { status: 404 });
			let n = await fetch(`${this.edge}by/${e.slice(25)}`, { signal: t });
			return n.ok ? new Response(await ar(et(await n.arrayBuffer(), "gzip"))) : n;
		}
		if (e.startsWith("https://static.okx.com/")) {
			let n = await fetch(e, { signal: t });
			if (!n.ok) return n;
			let [i, a] = cn(r.from(await n.arrayBuffer()));
			return new Response(or(i ? await ar(et(a)) : a));
		}
		if (!e.startsWith(ir)) return fetch(e, { signal: t });
		try {
			let n = await fetch(e, { signal: t });
			return this.bad = 0, n;
		} catch (e) {
			throw e?.name !== "AbortError" && e?.name !== "TimeoutError" && globalThis.navigator?.onLine !== !1 && ++this.bad >= 2 && (this.bad = 0, this.onLimit(3e4)), e;
		}
	};
	async #e(e) {
		let t = await fetch("https://api.gold-api.com/price/XAU", { signal: e });
		if (!t.ok) return t;
		let n = await t.json(), r = Number(n.price);
		return O([{
			ts: Date.parse(n.updatedAt),
			spreadProfilePrices: [{
				bid: r,
				ask: r
			}]
		}]);
	}
	#t = [];
	async #n(e) {
		let t = e.pathname.split("/products/")[1]?.split("/")[0];
		if (!t) {
			let e = [
				"JAN",
				"FEB",
				"MAR",
				"APR",
				"MAY",
				"JUN",
				"JUL",
				"AUG",
				"SEP",
				"OCT",
				"NOV",
				"DEC"
			], t = /* @__PURE__ */ new Date(), n = [];
			for (let r = 0; r < 4; r++) for (let i = 20; i <= 31; i++) {
				let a = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + r, i));
				a.getUTCDate() === i && a.getUTCDay() % 6 && a > t && n.push(`GOL-${i}${e[a.getUTCMonth()]}${String(a.getUTCFullYear()).slice(2)}-CDE`);
			}
			let r = await this.#r(n);
			if (!r.length) return O({}, 503);
			this.#t = r;
			let i = r.filter((e) => e.product_id === r[0].product_id);
			return O({ products: [{
				product_id: i[0].product_id,
				volume_24h: i.length,
				future_product_details: {
					contract_size: 1,
					contract_expiry: new Date(Date.now() + 2592e6).toISOString()
				}
			}] });
		}
		let n = Number(e.searchParams.get("start")) * 1e3, r = Number(e.searchParams.get("end")) * 1e3, i = r > Date.now() - 6e4, a = this.#t;
		return this.#t = [], i && !a.length && (a = await this.#r([t])), a = a.filter((e) => e.product_id === t && Date.parse(e.time) >= n && Date.parse(e.time) <= r), i && a.length ? O({ trades: a }) : O({}, 404);
	}
	#r(e) {
		return new Promise((t) => {
			let n = [], r = new WebSocket("wss://advanced-trade-ws.coinbase.com"), i = 0, a = () => {
				clearTimeout(i), clearTimeout(o);
				try {
					r.close();
				} catch {}
				t(n.sort((e, t) => Date.parse(t.time) - Date.parse(e.time)));
			}, o = setTimeout(a, 8e3);
			r.onopen = () => r.send(JSON.stringify({
				type: "subscribe",
				product_ids: e,
				channel: "market_trades"
			})), r.onerror = a, r.onmessage = (e) => {
				let t = JSON.parse(e.data);
				if (t.channel === "market_trades") for (let e of t.events) n.push(...e.trades);
				(t.channel === "market_trades" || t.channel === "subscriptions") && (clearTimeout(i), i = setTimeout(a, 400));
			};
		});
	}
}, cr = class {
	constructor() {
		throw Error("網頁版不用這個");
	}
}, lr = [
	[
		"btc",
		"BTCUSDT",
		"比特幣",
		"Bitcoin",
		0,
		3,
		.6,
		3,
		25,
		40,
		10,
		1,
		"顆"
	],
	[
		"eth",
		"ETHUSDT",
		"以太幣",
		"Ethereum",
		1,
		3,
		10,
		4,
		500,
		1.4,
		5,
		1,
		"顆"
	],
	[
		"bnb",
		"BNBUSDT",
		"幣安幣",
		"BNB",
		2,
		2,
		3.2,
		7,
		80,
		.29,
		10,
		1,
		"顆"
	],
	[
		"xrp",
		"XRPUSDT",
		"瑞波幣",
		"XRP",
		4,
		1,
		4e3,
		7,
		1e5,
		59e-5,
		2,
		1e3,
		"千顆"
	],
	[
		"sol",
		"SOLUSDT",
		"",
		"Solana",
		2,
		2,
		200,
		7,
		3e3,
		.05,
		2,
		1,
		"顆"
	],
	[
		"trx",
		"TRXUSDT",
		"波場",
		"TRON",
		5,
		0,
		2e3,
		7,
		5e4,
		62e-6,
		2,
		1e4,
		"萬顆"
	],
	[
		"hype",
		"HYPEUSDT",
		"",
		"Hyperliquid",
		2,
		2,
		40,
		6,
		1e3,
		.059,
		2,
		10,
		"十顆"
	],
	[
		"zec",
		"ZECUSDT",
		"大零幣",
		"Zcash",
		1,
		3,
		12,
		3,
		300,
		1.2,
		5,
		1,
		"顆"
	],
	[
		"xmr",
		"XMRUSDT",
		"門羅幣",
		"Monero",
		1,
		3,
		1.2,
		7,
		30,
		.43,
		2,
		1,
		"顆"
	],
	[
		"doge",
		"DOGEUSDT",
		"狗狗幣",
		"Dogecoin",
		5,
		0,
		4e4,
		7,
		1e6,
		42e-6,
		2,
		1e4,
		"萬顆"
	],
	[
		"link",
		"LINKUSDT",
		"",
		"Chainlink",
		3,
		2,
		120,
		7,
		3e3,
		.0064,
		2,
		100,
		"百顆"
	],
	[
		"ada",
		"ADAUSDT",
		"艾達幣",
		"Cardano",
		4,
		0,
		12e3,
		7,
		3e5,
		11e-5,
		1,
		1e3,
		"千顆"
	],
	[
		"xlm",
		"XLMUSDT",
		"恆星幣",
		"Stellar",
		5,
		0,
		3200,
		7,
		8e4,
		98e-6,
		5,
		1e4,
		"萬顆"
	],
	[
		"cc",
		"CCUSDT",
		"",
		"Canton",
		5,
		0,
		2e3,
		7,
		5e4,
		88e-6,
		5,
		1e4,
		"萬顆"
	],
	[
		"bch",
		"BCHUSDT",
		"比特幣現金",
		"Bitcoin Cash",
		2,
		3,
		2.4,
		7,
		60,
		.15,
		5,
		1,
		"顆"
	],
	[
		"ltc",
		"LTCUSDT",
		"萊特幣",
		"Litecoin",
		2,
		3,
		24,
		7,
		600,
		.036,
		1,
		10,
		"十顆"
	],
	[
		"near",
		"NEARUSDT",
		"",
		"NEAR Protocol",
		3,
		0,
		800,
		7,
		2e4,
		.0028,
		1,
		100,
		"百顆"
	],
	[
		"xaut",
		"XAUTUSDT",
		"泰達黃金",
		"Tether Gold",
		1,
		3,
		.08,
		7,
		2,
		.96,
		5,
		1,
		"顆"
	],
	[
		"uni",
		"UNIUSDT",
		"",
		"Uniswap",
		3,
		0,
		200,
		7,
		5e3,
		.0043,
		2,
		100,
		"百顆"
	],
	[
		"avax",
		"AVAXUSDT",
		"雪崩",
		"Avalanche",
		3,
		0,
		120,
		7,
		3e3,
		.0044,
		2,
		100,
		"百顆"
	],
	[
		"sui",
		"SUIUSDT",
		"",
		"Sui",
		4,
		1,
		2e3,
		7,
		5e4,
		51e-5,
		2,
		1e3,
		"千顆"
	],
	[
		"tao",
		"TAOUSDT",
		"",
		"Bittensor",
		2,
		3,
		8,
		7,
		200,
		.18,
		5,
		1,
		"顆"
	],
	[
		"gram",
		"GRAMUSDT",
		"",
		"Gram",
		4,
		1,
		120,
		7,
		3e3,
		63e-5,
		2,
		1e3,
		"千顆"
	],
	[
		"hbar",
		"HBARUSDT",
		"",
		"Hedera",
		5,
		0,
		4e3,
		7,
		1e5,
		38e-6,
		1,
		1e4,
		"萬顆"
	],
	[
		"vvv",
		"VVVUSDT",
		"",
		"Venice Token",
		2,
		2,
		24,
		4,
		600,
		.046,
		2,
		10,
		"十顆"
	],
	[
		"shib",
		"1000SHIBUSDT",
		"柴犬幣",
		"Shiba Inu",
		6,
		0,
		1e5,
		7,
		25e5,
		23e-7,
		1,
		1e5,
		"億顆"
	],
	[
		"qnt",
		"QNTUSDT",
		"",
		"Quant",
		2,
		1,
		2,
		7,
		50,
		.13,
		5,
		1,
		"顆"
	],
	[
		"ena",
		"ENAUSDT",
		"",
		"Ethena",
		5,
		0,
		8e3,
		7,
		2e5,
		17e-5,
		5,
		1e3,
		"千顆"
	],
	[
		"pepe",
		"1000PEPEUSDT",
		"青蛙幣",
		"Pepe",
		7,
		0,
		4e5,
		7,
		1e7,
		36e-7,
		10,
		1e5,
		"億顆"
	],
	[
		"paxg",
		"PAXGUSDT",
		"Pax 黃金",
		"PAX Gold",
		1,
		3,
		.2,
		7,
		5,
		.96,
		5,
		1,
		"顆"
	],
	[
		"aave",
		"AAVEUSDT",
		"",
		"Aave",
		2,
		1,
		8,
		7,
		200,
		.089,
		5,
		10,
		"十顆"
	],
	[
		"pieverse",
		"PIEVERSEUSDT",
		"",
		"Pieverse",
		3,
		0,
		80,
		7,
		2e3,
		.0089,
		5,
		100,
		"百顆"
	],
	[
		"jst",
		"JSTUSDT",
		"",
		"JUST",
		5,
		0,
		320,
		7,
		8e3,
		82e-6,
		2,
		1e4,
		"萬顆"
	],
	[
		"pump",
		"PUMPUSDT",
		"",
		"Pump.fun",
		6,
		0,
		4e5,
		7,
		1e7,
		41e-7,
		2,
		1e6,
		"百萬顆"
	],
	[
		"m",
		"MUSDT",
		"",
		"MemeCore",
		4,
		0,
		40,
		7,
		1e3,
		77e-5,
		2,
		1e3,
		"千顆"
	],
	[
		"morpho",
		"MORPHOUSDT",
		"",
		"Morpho",
		4,
		1,
		80,
		7,
		2e3,
		.0017,
		5,
		100,
		"百顆"
	],
	[
		"algo",
		"ALGOUSDT",
		"",
		"Algorand",
		5,
		1,
		3200,
		7,
		8e4,
		15e-5,
		5,
		1e3,
		"千顆"
	],
	[
		"sky",
		"SKYUSDT",
		"",
		"Sky",
		5,
		0,
		2400,
		7,
		6e4,
		53e-6,
		2,
		1e4,
		"萬顆"
	],
	[
		"aster",
		"ASTERUSDT",
		"",
		"Aster",
		4,
		0,
		400,
		7,
		1e4,
		29e-5,
		1,
		1e3,
		"千顆"
	],
	[
		"wld",
		"WLDUSDT",
		"世界幣",
		"Worldcoin",
		4,
		0,
		3200,
		7,
		8e4,
		31e-5,
		1,
		1e3,
		"千顆"
	],
	[
		"dot",
		"DOTUSDT",
		"波卡",
		"Polkadot",
		4,
		1,
		800,
		7,
		2e4,
		54e-5,
		2,
		1e3,
		"千顆"
	],
	[
		"icp",
		"ICPUSDT",
		"",
		"Internet Computer",
		3,
		0,
		240,
		7,
		6e3,
		.0015,
		1,
		100,
		"百顆"
	],
	[
		"etc",
		"ETCUSDT",
		"以太坊經典",
		"Ethereum Classic",
		3,
		2,
		32,
		7,
		800,
		.0045,
		2,
		100,
		"百顆"
	],
	[
		"ondo",
		"ONDOUSDT",
		"",
		"Ondo",
		4,
		1,
		4e3,
		7,
		1e5,
		25e-5,
		1,
		1e3,
		"千顆"
	],
	[
		"arb",
		"ARBUSDT",
		"",
		"Arbitrum",
		5,
		1,
		4e3,
		7,
		1e5,
		12e-5,
		5,
		1e4,
		"萬顆"
	],
	[
		"night",
		"NIGHTUSDT",
		"",
		"Midnight",
		5,
		0,
		2400,
		7,
		6e4,
		52e-6,
		2,
		1e4,
		"萬顆"
	],
	[
		"jup",
		"JUPUSDT",
		"",
		"Jupiter",
		4,
		0,
		800,
		7,
		2e4,
		21e-5,
		1,
		1e3,
		"千顆"
	],
	[
		"kas",
		"KASUSDT",
		"",
		"Kaspa",
		5,
		0,
		3200,
		7,
		8e4,
		26e-6,
		1,
		1e4,
		"萬顆"
	],
	[
		"pol",
		"POLUSDT",
		"",
		"POL",
		5,
		0,
		1600,
		7,
		4e4,
		43e-6,
		2,
		1e4,
		"萬顆"
	],
	[
		"lit",
		"LITUSDT",
		"",
		"Lighter",
		4,
		1,
		120,
		7,
		3e3,
		.0034,
		10,
		100,
		"百顆"
	]
], ur = [[[
	"nas",
	"QQQUSDT",
	"那斯達克",
	"Nasdaq 100",
	1,
	2,
	6,
	9,
	150,
	10,
	25,
	1,
	"手"
], {
	inst: "US100-USD",
	dp: 2,
	k: 41.08,
	tag: "NAS100",
	unit: "股",
	keys: "納指 納斯達克 那斯達克100 nasdaq nasdaq100 nas100 us100 ustec ndx nq qqq",
	about: "幣安 QQQ 永續的真實成交，換算成指數點數。價位跟真的指數很接近；量只有這一家的，當參考"
}]], dr = lr.map(([e, t, n, r, i, a, o, s, c, l, u, d, f]) => ({
	id: e,
	sym: t,
	zh: n,
	en: r,
	dp: i,
	qd: a,
	small: o,
	days: s,
	big: c,
	pt: l,
	row: u,
	lot: d,
	lotName: f,
	C: e.toUpperCase(),
	k1: t.startsWith("1000")
}));
dr.push(...ur.map(([[e, t, n, r, i, a, o, s, c, l, u, d, f], p]) => ({
	id: e,
	sym: t,
	zh: n,
	en: r,
	dp: i,
	qd: a,
	small: o,
	days: s,
	big: c,
	pt: l,
	row: u,
	lot: d,
	lotName: f,
	C: e.toUpperCase(),
	k1: !1,
	idx: p
}))), Object.fromEntries(dr.map((e) => [e.id, e]));
// cfd60src/server/feeds/crypto.mjs
var ei = 36e5, k = 864e5, A = 6e4, ti = (e) => new Promise((t) => setTimeout(t, e)), ni = (e, t) => {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = n + r >> 1;
		e[i] < t ? n = i + 1 : r = i;
	}
	return n;
}, ri = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, ii = () => ({
	t: [],
	p: [],
	q: [],
	s: []
}), ai = (e, t) => {
	for (let n of "tpqs") {
		let r = e[n], i = t[n];
		for (let e = 0; e < i.length; e++) r.push(i[e]);
	}
}, j = (e) => new Date(e).toISOString().slice(0, 10).replace(/-/g, ""), M = (e) => Date.UTC(+e.slice(0, 4), e.slice(4, 6) - 1, +e.slice(6, 8)), N = (e, t = 1) => j(M(e) + t * k), oi = 6e3, P = Object.fromEntries(dr.map((e) => [e.id, {
	id: e.id,
	sym: e.sym,
	file: e.C,
	unit: e.k1 ? `1000${e.C}` : e.idx?.unit ?? e.C,
	scale: 10 ** (e.idx?.dp ?? e.dp),
	qd: e.qd,
	small: e.small,
	loose: !0,
	days: e.days,
	quick: e.days < 7 ? oi : 4e3,
	day: j,
	open: M,
	live: e.idx ? `幣安 QQQ 永續即時（真實成交，換算成 ${e.idx.tag} 點數）` : `幣安 ${e.C} 即時（真實成交）`,
	rest: "",
	idx: e.idx
}])), si = 17e5, ci = 3e4, li = 47 * ei;
function ui(e, t) {
	let n = ii(), r = e.t.length, i = on(n, t);
	for (let a = 0; a < r; a++) if (i.sec(Math.floor(e.t[a] / 1e3)), Math.abs(e.s[a]) === 1 && e.q[a] < t.small && !(a + 1 < r && Math.abs(e.s[a + 1]) === 2)) i.put(e.t[a], Math.round(e.p[a] * t.scale) * 2 + +(e.s[a] > 0), e.p[a], e.q[a], e.s[a]);
	else {
		for (let t of "tpqs") n[t].push(e[t][a]);
		i.big();
	}
	return i.end(), n;
}
async function di({ body: e, mkt: t, day: n, out: r }) {
	let i = P[t], [a, o, s, c] = cn(Buffer.from(e)), l = ii(), u = "", d = [], f = 0, p = 0, m = 0, h = 0, g = 0, _ = 0, v = (e) => {
		let t = d.length;
		if (!e && t) {
			let e = Math.floor(d[t - 1][1] / 1e3);
			for (; t > 0 && Math.floor(d[t - 1][1] / 1e3) === e;) t--;
		}
		t && (ai(l, sn(d.slice(0, t), i)), d = d.slice(t));
	}, y = (e) => {
		h += e.length, g = c;
		let t = u + e.toString("latin1"), n = t.lastIndexOf("\n") + 1;
		u = t.slice(n);
		for (let e of t.slice(0, n).split("\n")) b(e);
		v(!1);
	}, b = (e) => {
		let t = e.split(","), n = Number(t[0]);
		n > p && Number(t[1]) > 0 && (f ? m += n - p - 1 : f = n, p = n, _ = Math.max(_, Number(t[5])), d.push([
			n,
			_,
			Number(t[1]),
			Number(t[2]),
			t[6].trim().toLowerCase() === "true" ? -1 : 1
		]));
	};
	if (a) {
		let e = tt({ chunkSize: 1 << 20 });
		e.end(o);
		for await (let t of e) y(t);
	} else y(o);
	if (b(u), v(!0), !f || h !== s || g !== c) throw Error("壞檔");
	if (j(l.t[0]) !== n) throw Error("日期不對");
	return ia(r, {
		from: f,
		to: p,
		tight: !0,
		parts: [{
			a: f,
			b: p,
			...l
		}]
	}, i), {
		from: f,
		to: p,
		n: l.t.length,
		t0: l.t[0],
		t1: l.t[l.t.length - 1],
		raw: p - f + 1 - m,
		lost: m
	};
}
var ea = (e) => new Promise((t, n) => {
	let r = new cr(new URL(import.meta.url), { workerData: {
		job: "crypto-zip",
		...e
	} });
	r.once("message", (e) => e.error ? n(Error(e.error)) : t(e)), r.once("error", n), r.once("exit", () => n(/* @__PURE__ */ Error("沒做完"))), r.unref();
}), ta = Promise.resolve(), na = (e) => {
	let t = ta.then(e, e);
	return ta = t.catch(() => {}), t;
};
function ra(e, t) {
	let n = e.parts.length === 1 ? e.parts[0] : e.parts.reduce((e, t) => (ai(e, t), e), ii()), r = 0;
	return JSON.stringify({
		source: `Binance ${t.sym} aggTrades`,
		unit: t.unit,
		priceScale: t.scale,
		events: 1,
		from: e.from || 0,
		to: e.to || 0,
		tight: !!e.tight,
		parts: e.parts.map((e) => [
			e.a,
			e.b,
			e.t.length
		]),
		t: n.t.map((e) => {
			let t = e - r;
			return r = e, t;
		}),
		p: n.p.map((e) => Math.round(e * t.scale)),
		q: n.q,
		s: n.s
	});
}
function ia(e, t, n) {
	let r = `${e}.${process.pid}.tmp`;
	try {
		let i = ne(r, "w");
		try {
			let e = Buffer.from(ra(t, n));
			for (let t = 0; t < e.length;) t += re(i, e, t);
		} finally {
			ie(i);
		}
		v(r, e);
	} catch (e) {
		try {
			y(r);
		} catch {}
		throw e;
	}
}
var aa = class {
	#e = [];
	#t = 0;
	#n = 0;
	#r = 0;
	#i = 0;
	watched = /* @__PURE__ */ new Set();
	opening = /* @__PURE__ */ new Set();
	used = 0;
	constructor({ perMin: e = 65, bg: t = 40, now: n = Date.now } = {}) {
		Object.assign(this, {
			perMin: e,
			bg: t,
			now: n
		});
	}
	block(e, t = !1) {
		let n = this.now() + e;
		this.#i = Math.max(this.#i, n), t || (this.#r = Math.max(this.#r, n));
	}
	#a = 0;
	#o = 0;
	#s = 0;
	full(e = 1) {
		let t = Math.floor(this.now() / A);
		return t !== this.#a && (this.#a = t, this.#o = 0), this.#o + 20 * (this.#s + e) > 2300;
	}
	sent(e = 1) {
		this.#s += e;
	}
	back(e, t = 1) {
		this.#s -= t;
		let n = Math.floor(this.now() / A);
		n !== this.#a && (this.#a = n, this.#o = 0), this.#o = Math.max(this.#o, e);
	}
	async take(e, t = () => !0, n = 1) {
		e || this.#t++;
		try {
			for (;;) {
				if (!t()) throw Error("stopped");
				let r = this.now();
				for (; this.#e.length && this.#e[0] <= r - A;) this.#e.shift();
				if (r >= (e ? this.#i : this.#r) && (e ? !this.#t && this.#e.length < this.bg && r - this.#n >= A / this.bg : this.#e.length + n <= this.perMin)) {
					for (let e = 0; e < n; e++) this.#e.push(r);
					e && (this.#n = r), this.used += n;
					return;
				}
				await ti(e ? 60 : 25);
			}
		} finally {
			e || this.#t--;
		}
	}
}, oa = new aa(), sa = class {
	#e = "";
	#t = /* @__PURE__ */ new Map();
	#n = /* @__PURE__ */ new Set();
	#r = !1;
	#i = !1;
	#a = 0;
	#o = null;
	#s = 0;
	#c = 0;
	#l = {
		state: "idle",
		msg: ""
	};
	#u = {
		state: "idle",
		msg: ""
	};
	#d = 0;
	#f = 0;
	#p = 0;
	#m = A;
	#h = !1;
	#g = 0;
	#_ = /* @__PURE__ */ new Map();
	#v = "";
	constructor(e, t, { idleMs: n = 6e5, now: r = Date.now, fetcher: i = fetch, Socket: a, gate: o = oa, tickMs: s = 1e3, holdMs: c = 15e3, soonMs: l = 1500, unzip: u = ea, quick: d = P[t].quick, big: f = ci } = {}) {
		Object.assign(this, {
			dir: e,
			mkt: P[t],
			idleMs: n,
			now: r,
			gate: o,
			tickMs: s,
			holdMs: c,
			soonMs: l,
			unzip: u,
			quick: d,
			big: f,
			boot: ri(),
			rev: 0
		});
		let p = this.mkt.sym.toLowerCase();
		this.base = new er(e, {
			mkt: this.mkt,
			ws: `wss://fstream.binance.com/market/ws/${p}@aggTrade/${p}@markPrice`,
			now: r,
			fetcher: i,
			...a ? { Socket: a } : {},
			always: !0,
			gate: o,
			begin: () => this.#M(),
			sink: (...e) => this.#N(...e)
		});
	}
	get running() {
		return this.#a > 0;
	}
	get watched() {
		return this.#n.size > 0;
	}
	#y(e) {
		return S(this.dir, `${this.mkt.file}_trades_${e}.json`);
	}
	#b() {
		return j(this.now());
	}
	#x() {
		let e = this.#b();
		return Array.from({ length: this.mkt.days }, (t, n) => N(e, n + 1 - this.mkt.days));
	}
	#S() {
		return [...this.#t.keys()].filter((e) => this.#t.get(e).n).sort();
	}
	#C(e) {
		let t = this.#t.get(e);
		return t || this.#t.set(e, t = {
			from: 0,
			to: 0,
			parts: [],
			n: 0,
			dirty: !1,
			disk: !1,
			tight: !0
		}), t;
	}
	#w(e) {
		let t = JSON.parse(h(this.#y(e), "utf8")), n = t.t.length, r = this.mkt.scale;
		if (!n || t.p.length !== n || t.q.length !== n || t.s.length !== n || t.priceScale !== r || !t.parts?.length) throw Error("壞檔");
		let i = 0, a = 0, o = 0, s = t.t.map((e) => i += e), c = t.p.map((e) => e / r);
		if (j(s[0]) !== e || !s.every((e, t) => Number.isFinite(e) && (!t || e >= s[t - 1])) || !c.every((e) => e > 0) || !t.q.every((e) => e >= 0)) throw Error("壞檔");
		let l = t.parts.map(([e, n, r]) => {
			if (!(e > o) || !(n >= e) || !(r > 0)) throw Error("壞檔");
			o = n;
			let i = {
				a: e,
				b: n,
				t: s.slice(a, a + r),
				p: c.slice(a, a + r),
				q: t.q.slice(a, a + r),
				s: t.s.slice(a, a + r)
			};
			return a += r, i;
		});
		if (a !== n) throw Error("壞檔");
		return {
			from: t.from,
			to: t.to,
			tight: !!t.tight,
			parts: l,
			n,
			dirty: !1,
			disk: !1
		};
	}
	#T() {
		if (this.#r) return;
		this.#r = !0, this.boot = ri(), this.rev = 0;
		for (let e of this.#x()) if (m(this.#y(e))) {
			try {
				this.#t.set(e, this.#w(e));
			} catch {
				try {
					v(this.#y(e), `${this.#y(e)}.bad-${this.now()}`);
				} catch {}
				continue;
			}
			this.#O(e);
		}
		for (let e of this.#S()) this.#D(e);
		let e = this.#t.get(this.#S().pop())?.parts.at(-1), t = e ? e.t1 ?? e.t[e.t.length - 1] : 0;
		this.#i = t > this.now() - 2 * A;
	}
	#E(e) {
		let t = this.#C(e);
		if (!t.disk) return t;
		try {
			let n = this.#w(e);
			Object.assign(t, {
				parts: n.parts,
				n: n.n,
				disk: !1
			});
		} catch {
			Object.assign(t, {
				parts: [],
				n: 0,
				disk: !1,
				tight: !0
			});
		}
		return t;
	}
	#D(e) {
		let t = this.#t.get(e);
		!t || t.disk || t.dirty || e >= (this.#S().pop() ?? "") || this.#F(e) || (t.parts = t.parts.map((e) => ({
			a: e.a,
			b: e.b,
			t0: e.t[0],
			t1: e.t[e.t.length - 1]
		})), t.disk = !0);
	}
	#O(e) {
		let t = this.#t.get(e);
		if (!(!t || t.disk || t.tight)) {
			this.#k(t);
			for (let e of t.parts) Object.assign(e, ui(e, this.mkt));
			t.n = t.parts.reduce((e, t) => e + t.t.length, 0), t.tight = t.dirty = !0;
		}
	}
	#k(e) {
		if (e.disk || e.parts.length < 2) return;
		let t = [];
		for (let n = 0, r; n < e.parts.length; n = r) {
			for (r = n + 1; r < e.parts.length && e.parts[r].a === e.parts[r - 1].b + 1;) r++;
			if (r === n + 1) {
				t.push(e.parts[n]);
				continue;
			}
			let i = {
				a: e.parts[n].a,
				b: e.parts[r - 1].b,
				...ii()
			};
			for (let t = n; t < r; t++) ai(i, e.parts[t]);
			t.push(i);
		}
		e.parts = t;
	}
	#A() {
		this.#d = this.now();
		let e = this.#x();
		for (let [t, n] of [...this.#t]) if (t < e[0]) this.#t.delete(t);
		else {
			if (n.dirty && n.n) try {
				this.dir, this.#k(n), ia(this.#y(t), n, this.mkt), n.dirty = !1;
			} catch {
				continue;
			}
			this.#D(t);
		}
		try {
			for (let t of b(this.dir)) {
				let n = /_trades_(\d{8})\.json/.exec(t);
				n && (n[1] < e[0] || t.endsWith(".tmp") && Date.now() - _(S(this.dir, t)).mtimeMs > ei) && y(S(this.dir, t));
			}
		} catch {}
	}
	files() {
		if (this.#T(), !this.#i) return [];
		let e = this.#x(), t = [], n = 0;
		for (let r of this.#S().filter((t) => e.includes(t)).reverse()) {
			let e = this.#t.get(r);
			if (n += e.n, t.length >= 2 && n > si) break;
			let i = `${this.mkt.file}_trades_${r}.json`;
			t.unshift({
				name: i,
				url: `/api/ref/${i}?v=${this.boot}.${this.rev}.${e.n}`,
				bytes: e.disk ? this.#j(r) : e.n * 17,
				boot: this.boot,
				rev: this.rev
			});
		}
		return t;
	}
	#j(e) {
		try {
			return _(this.#y(e)).size;
		} catch {
			return 0;
		}
	}
	body(e) {
		this.#T();
		let t = this.#t.get(e);
		if (!t?.n) return null;
		if (t.disk) try {
			return h(this.#y(e));
		} catch {
			return null;
		}
		return this.#k(t), Buffer.from(ra(t, this.mkt));
	}
	rows(e) {
		this.#T();
		let t = this.#t.get(e);
		if (!t?.n) return [];
		if (t.disk) try {
			return this.#w(e).parts;
		} catch {
			return [];
		}
		return t.parts;
	}
	any(e, t, n) {
		this.#T();
		let r = this.#t.get(e);
		return !!r?.n && r.parts.some((e) => e.t ? (e.t[ni(e.t, t)] ?? 1e400) < n : e.t0 < n && e.t1 >= t);
	}
	saved() {
		return this.#T(), this.#A(), this.files().map((e) => ({
			...e,
			bytes: this.#j(/\d{8}/.exec(e.name)[0]),
			dir: this.dir
		})).filter((e) => e.bytes > 0);
	}
	async #M() {
		this.#T();
		let e = async (e) => {
			let t = (await this.base.get(`${it}?symbol=${this.mkt.sym}&${e}`)).json();
			if (!Array.isArray(t) || !t.length) throw Error(t?.msg ?? "沒有成交");
			return t;
		}, t = (await e("limit=1"))[0].a, n = this.#S().pop(), r = n && this.#t.get(n).parts.at(-1), i = r ? r.t1 ?? r.t[r.t.length - 1] : 0;
		if (r && t - r.b <= this.quick * 2) return {
			id: r.b,
			ms: i,
			last: i
		};
		let a = await e(`limit=1000&fromId=${Math.max(1, t - this.quick)}`), o = Math.floor(a[0].T / 1e3), s = a.findIndex((e) => Math.floor(e.T / 1e3) !== o);
		return s < 0 && (s = 0), {
			id: a[s].a - 1,
			ms: a[s].T,
			last: Math.max(i, a[s].T - 1)
		};
	}
	#N(e, t, n, r) {
		let i = this.#E(e), a = i.parts.at(-1);
		if (!(a && a.b >= r)) {
			if (a && a.b + 1 === n) ai(a, t), a.b = r;
			else {
				let o = this.#t.get(N(e, -1)), s = o?.parts.at(-1);
				!a && s && s.b + 1 === n && (i.from = n, o.to = s.b), i.parts.push({
					a: n,
					b: r,
					...t
				});
			}
			i.n += t.t.length, i.dirty = !0, i.tight = !1, this.#P(this.#n, t);
		}
	}
	#P(e, t, n = 0) {
		for (let r; n < t.t.length; n = r) {
			for (r = Math.min(t.t.length, n + 2e4); r < t.t.length && t.t[r] === t.t[r - 1];) r++;
			let i = n === 0 && r === t.t.length ? {
				t: t.t,
				p: t.p,
				q: t.q,
				s: t.s
			} : {
				t: t.t.slice(n, r),
				p: t.p.slice(n, r),
				q: t.q.slice(n, r),
				s: t.s.slice(n, r)
			};
			for (let t of e) t.send("trades", i);
		}
	}
	short(e) {
		return !!this.#F(e);
	}
	#F(e) {
		let t = this.#t.get(e), n = M(e), r = n + k, i = (e) => e.t0 ?? e.t[0], a = (e) => e.t1 ?? e.t[e.t.length - 1];
		if (!t || !t.parts.length) return {
			a: t?.from ?? 0,
			b: t?.to ?? 0,
			t0: n,
			t1: Math.min(r, this.now())
		};
		let o = t.parts, s = o[o.length - 1];
		if (e < this.#b() && (t.to ? s.b < t.to : a(s) < r - 1e3 || e < (this.#S().pop() ?? ""))) return {
			a: s.b + 1,
			b: t.to,
			t0: a(s),
			t1: r
		};
		for (let e = o.length - 1; e > 0; e--) if (o[e].a > o[e - 1].b + 1) return {
			a: o[e - 1].b + 1,
			b: o[e].a - 1,
			t0: a(o[e - 1]),
			t1: i(o[e])
		};
		return t.from && o[0].a <= t.from ? null : {
			a: t.from,
			b: o[0].a - 1,
			t0: n,
			t1: i(o[0])
		};
	}
	#I(e) {
		if (!this.#F(e)) return 0;
		let t = this.#t.get(e);
		if (!t?.from || !t.to && e < this.#b()) {
			let n = t?.parts ?? [], r = n.reduce((e, t) => e + t.b - t.a + 1, 0), i = n.reduce((e, t) => e + (t.t1 ?? t.t.at(-1)) - (t.t0 ?? t.t[0]), 0), a = Math.min(k, this.now() - M(e));
			return i > A ? Math.max(1, Math.round(r / i * Math.max(0, a - i))) : 1e400;
		}
		let n = 0, r = t.from;
		for (let e of t.parts) n += Math.max(0, e.a - r), r = e.b + 1;
		return t.to ? n + Math.max(0, t.to + 1 - r) : n;
	}
	#L(e) {
		let t = this.now(), n = this.#b();
		for (let r of this.#x().reverse()) {
			let i = this.#F(r);
			if (!i) continue;
			let a = r < n, o = i.t1 < t - li, s = (this.#_.get(r) ?? 0) > t, c = a && (o || this.#I(r) > this.big);
			if (e === "zip" ? c && !s : (a || this.#t.get(r)?.parts.length) && !o && (!c || s)) return r;
		}
		return "";
	}
	async #R(e, t) {
		for (let n = 0; e === this.#a;) try {
			let r = this.#L(t);
			t === "rest" && (r && this.#n.size ? this.gate.watched.add(this) : this.gate.watched.delete(this));
			let i = this.gate.opening.size > +!!this.gate.opening.has(this);
			if (!r || (t === "rest" ? this.gate.opening.size : i && !this.gate.opening.has(this)) || !this.#n.size && this.gate.watched.size) {
				await ti(this.tickMs);
				continue;
			}
			await (t === "zip" ? this.#z(e, r) : this.#H(e, r)), n = 0;
		} catch {
			if (e !== this.#a) return;
			n++, await ti(Math.min(6e4, this.tickMs * 2 ** n));
		}
	}
	async #z(e, t) {
		await na(async () => {
			if (e !== this.#a) return;
			let n = `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6)}`, r = this.mkt.sym, i = `${this.#y(t)}.zip-${process.pid}.tmp`;
			this.#v = t, this.#K();
			try {
				let a = await this.base.get(`${at}/${r}/${r}-aggTrades-${n}.zip`, {
					tries: 2,
					ms: 18e4,
					max: 2e8
				});
				if (e !== this.#a) return;
				if (a.status !== 200) {
					this.#_.set(t, this.now() + 10 * A);
					return;
				}
				this.dir;
				let o = await this.unzip({
					body: new Uint8Array(a.body),
					mkt: this.mkt.id,
					day: t,
					out: i
				});
				if (e !== this.#a) return;
				v(i, this.#y(t));
				let s = this.#C(t);
				Object.assign(s, {
					from: o.from,
					to: o.to,
					parts: [{
						a: o.from,
						b: o.to,
						t0: o.t0,
						t1: o.t1
					}],
					n: o.n,
					dirty: !1,
					disk: !0,
					tight: !0
				}), this.#C(N(t)).from = o.to + 1;
				let c = this.#t.get(N(t, -1));
				c && (c.to = o.from - 1), this.#g = Math.max(this.#g, M(t) + k), this.#W();
			} catch (n) {
				throw e === this.#a && this.#_.set(t, this.now() + A), n;
			} finally {
				this.#v = "";
				try {
					y(i);
				} catch {}
			}
		});
	}
	async #B(e) {
		let t = (await this.base.get(`${it}?symbol=${this.mkt.sym}&${e}`, { bg: !0 })).json();
		if (!Array.isArray(t)) throw Object.assign(Error(t?.msg ?? "回應不對"), { old: t?.code === -4166 });
		return t.map(er.row);
	}
	async #V(e) {
		let t = this.#C(e);
		if (t.from) return t.from;
		let n = this.#t.get(N(e, -1));
		if (n?.to) return t.from = n.to + 1;
		let r = await this.#B(`limit=1&startTime=${M(e)}`);
		if (!r.length || j(r[0][1]) !== e) throw Error("還沒有");
		return n && (n.to = r[0][0] - 1), t.from = r[0][0];
	}
	async #H(e, t) {
		try {
			let n = this.#E(t);
			!n.to && t < this.#b() && (n.to = await this.#V(N(t)) - 1), await this.#V(t);
			let r = this.#F(t);
			if (e !== this.#a || !r?.a || !r.b) {
				e === this.#a && this.#W();
				return;
			}
			let i = Math.min(4, Math.ceil((r.b - r.a + 1) / 1e3)), a = Math.max(r.a, r.b - i * 1e3 + 1), o = (await Promise.all(Array.from({ length: i }, (e, t) => this.#B(`limit=1000&fromId=${a + t * 1e3}`)))).flat().filter((e) => e[0] >= a && e[0] <= r.b);
			if (e !== this.#a) return;
			if (o.length !== r.b - a + 1 || o.some((e, t) => e[0] !== a + t)) throw Error("少了幾號");
			if (a > r.a) {
				let e = (e) => {
					let t = e(o[0]), n = o.findIndex((n) => e(n) !== t);
					return n > 0 ? n : 0;
				};
				o = o.slice(e((e) => Math.floor(e[1] / 1e3)) || e((e) => e[1]));
			}
			this.#U(t, o);
		} catch (n) {
			throw n.old && e === this.#a && this.#_.set(t, Math.min(this.#_.get(t) ?? 0, this.now() + A)), n;
		}
	}
	#U(e, t) {
		let n = this.#E(e), r = t[0][0], i = t[t.length - 1][0], a = n.parts, o = a.findIndex((e) => e.a > i), s = o < 0 ? a.length : o, c = a[s - 1], l = a[s];
		if (c && c.b >= r) return;
		let u = sn(t, this.mkt), d = l ? l.t[0] : 1e400, f = c ? c.t[c.t.length - 1] : -1e400;
		for (let e = 0; e < u.t.length; e++) f = u.t[e] = Math.min(d, Math.max(f, u.t[e]));
		a.splice(s, 0, {
			a: r,
			b: i,
			...u
		}), n.n += u.t.length, n.dirty = !0, this.#W();
	}
	#W() {
		if (!this.#i) return;
		let e = !this.#x().some((e) => this.#F(e)), t = this.now();
		this.#e && !this.#F(this.#e) && (this.#e = "", this.#p = -1e15, this.#m = A / 2), !e && t - this.#p < this.#m ? this.#h = !0 : (this.#h = !1, this.#p = t, this.#m = e ? A : Math.min(8 * A, this.#m * 2), this.rev++, e && this.#A(), this.#K());
	}
	#G() {
		let e = this.#x().reverse().filter((e) => this.#F(e));
		if (!e.length) return "";
		let t = (e) => new Date(e + 8 * ei).toISOString().slice(11, 16), n = (e) => `${+e.slice(4, 6)}/${+e.slice(6)}`, r = this.#v, i = this.#L("rest"), a = r || i;
		if (!a) {
			let t = e.filter((e) => this.#F(e).t1 < this.now() - li);
			return t.length ? `${t.map(n).join("、")} 有一段還補不到，會自動再試` : `補前面的成交…${n(e[0])}`;
		}
		if (a === r || !this.#t.get(a)?.parts.length) return `補前面的成交…${n(a)}`;
		let o = this.#F(a), s = e.filter((e) => e === this.#b() || (this.#_.get(e) ?? 0) > this.now()).reduce((e, t) => e + this.#I(t), 0), c = Math.ceil(s / 1e3 / this.gate.bg * Math.max(1, this.gate.watched.size));
		return `補前面的成交…${n(a)} ${t(M(a))}～${t(o.t1)}${Number.isFinite(c) ? `（約 ${c} 分鐘）` : ""}`;
	}
	#K() {
		let e = this.#l, t = e.msg.replaceAll("Binance", "幣安"), n = "connecting", r = t || "連線中…";
		if (e.state === "live") {
			let e = this.#G();
			this.#i ? (n = "live", r = this.mkt.live + (e ? `・${e}` : "")) : r = e || "補前面的成交…";
		}
		let i = this.#i ? this.boot : `${this.boot}-pre`, a = this.#u;
		if (a.state !== n || a.msg !== r || a.boot !== i || a.rev !== this.rev) {
			this.#u = {
				state: n,
				msg: r,
				boot: i,
				rev: this.rev
			};
			for (let e of this.#n) e.send("status", {
				...this.#u,
				source: "binance"
			});
		}
	}
	#q() {
		if (this.#i) return;
		let e = this.now() - this.#f;
		e > A && this.gate.opening.delete(this);
		let t = N(this.#b(), -1);
		(this.#t.get(this.#b())?.n || this.#S().length) && (this.#l.state === "live" ? this.#L("zip") !== t || e > this.soonMs : e > 4 * this.holdMs) && (this.#i = !0, this.#p = this.now(), this.#e = this.#L("zip") === t ? t : "", this.gate.opening.delete(this), this.#K());
	}
	#J() {
		if (this.#q(), this.#h && this.now() - this.#p >= this.#m && this.#W(), this.#K(), this.now() - this.#d < (this.#x().some((e) => this.#F(e)) ? 2 : 5) * A) return;
		let e = this.#b();
		for (let [t, n] of this.#t) t < e && !n.tight && !n.disk && this.now() > M(t) + k + 10 * A && (this.#O(t), this.#g = Math.max(this.#g, M(t) + k));
		this.#A();
	}
	attach(e, { from: t, after: n } = {}) {
		if (clearTimeout(this.#c), this.start(), Number.isFinite(t) && t <= this.#g) e.send("status", {
			...this.#u,
			state: "connecting",
			msg: "前面的成交整理過，重新載入…",
			source: "binance",
			boot: `${this.boot}-new`,
			rev: this.rev
		});
		else {
			let r = Number.isFinite(t) ? t : Number.isFinite(n) ? n + 1 : this.now() - k;
			for (let t of this.#S()) {
				if (M(t) + k + ei < r) continue;
				let n = this.#t.get(t);
				if (n.disk) try {
					n = this.#w(t);
				} catch {
					continue;
				}
				for (let t of n.parts) t.t[t.t.length - 1] >= r && this.#P([e], t, ni(t.t, r));
			}
			e.send("status", {
				...this.#u,
				state: this.#u.state === "idle" ? "connecting" : this.#u.state,
				msg: this.#u.msg || "連線中…",
				source: "binance",
				boot: this.#u.boot ?? (this.#i ? this.boot : `${this.boot}-pre`),
				rev: this.rev
			});
		}
		return this.#n.add(e), () => {
			this.#n.delete(e), this.#n.size || (clearTimeout(this.#c), this.#c = setTimeout(() => this.stop(), this.idleMs), this.#c.unref?.());
		};
	}
	start() {
		if (clearTimeout(this.#c), this.#a) return;
		this.#T();
		let e = this.#a = Date.now() + Math.random();
		this.#f = this.#d = this.#p = this.now(), this.#m = A, this.#i || this.gate.opening.add(this), this.#o = this.base.attach({
			send: (e, t) => {
				e === "status" && (this.#l = t, this.#q(), this.#K());
			},
			end() {}
		}, { after: this.now() + k }), this.#s = setInterval(() => {
			if (e === this.#a) try {
				this.#J();
			} catch {}
		}, this.tickMs), this.#R(e, "zip"), this.#R(e, "rest");
	}
	stop() {
		if (clearTimeout(this.#c), this.#a) {
			this.#a = 0, clearInterval(this.#s), this.gate.watched.delete(this), this.gate.opening.delete(this), this.#o?.(), this.base.stop(), this.#A(), this.#t.clear(), this.#_.clear(), this.#r = this.#i = this.#h = !1, this.#g = 0, this.#v = "", this.#l = {
				state: "idle",
				msg: ""
			}, this.#u = {
				state: "idle",
				msg: ""
			};
			for (let e of this.#n) e.end?.();
			this.#n.clear();
		}
	}
}, ca = class {
	#e = {};
	#t = null;
	#n = 0;
	constructor(e, t, { fetcher: n = fetch, now: r = Date.now } = {}) {
		Object.assign(this, {
			mkt: P[t],
			dir: e,
			file: S(e, "days.json"),
			fetcher: n,
			now: r
		});
		try {
			this.#e = JSON.parse(h(this.file, "utf8")).ohlc ?? {};
		} catch {}
	}
	async get() {
		return !this.#e[N(j(this.now()), -1)] && this.now() >= this.#n && await (this.#t ??= this.#r().catch(() => {
			this.#n = this.now() + 3e4;
		}).finally(() => {
			this.#t = null;
		})), {
			ohlc: this.#e,
			opens: {}
		};
	}
	async #r() {
		let e = await this.fetcher(`https://fapi.binance.com/fapi/v1/klines?symbol=${this.mkt.sym}&interval=1d&limit=61`, { signal: AbortSignal.timeout(8e3) });
		if (!e.ok) throw Error(`HTTP ${e.status}`);
		let t = this.mkt.scale, n = {}, r = j(this.now());
		for (let i of await e.json()) {
			let e = j(i[0]), a = i.slice(1, 5).map((e) => Math.round(Number(e) * t) / t);
			e < r && a.every((e) => e > 0) && (n[e] = a);
		}
		if (!Object.keys(n).length) throw Error("沒有資料");
		this.#e = n;
		try {
			this.dir, g(`${this.file}.tmp`, JSON.stringify({ ohlc: n })), v(`${this.file}.tmp`, this.file);
		} catch {}
	}
}, la = 36e5, ua = 864e5, da = (e) => /\d{8}/.exec(e)[0], eo = class {
	#e = null;
	#t = /* @__PURE__ */ new Map();
	constructor(e, { days: t = 7, quick: n = 3e4, onHeal: r = () => {}, ...i } = {}) {
		P["xau-b"] = {
			id: "xau-b",
			sym: "XAUUSDT",
			file: "XAUB",
			unit: "oz",
			scale: 10,
			qd: 3,
			small: 10,
			loose: !1,
			days: t,
			quick: n,
			day: j,
			open: M,
			live: "Binance 黃金即時（真實成交）",
			rest: ""
		}, this.c = new sa(S(e, "base"), "xau-b", {
			...i,
			quick: n
		}), this.onHeal = r, this.always = !1, this.msg = "";
	}
	#n() {
		let e = this.c.files(), t = /* @__PURE__ */ new Map(), n = Date.now();
		for (let r of e) {
			let e = M(da(r.name));
			for (let i = 0; i < 24 && e + i * la < n; i++) {
				let n = T(e + i * la);
				n && (t.get(n) ?? t.set(n, /* @__PURE__ */ new Set()).get(n)).add(r);
			}
		}
		if (t.size > 1 && e.length) {
			let n = [...t.keys()].sort()[0];
			E(n) < M(da(e[0].name)) && t.delete(n);
		}
		return new Map([...t].sort((e, t) => e[0] < t[0] ? -1 : 1));
	}
	files() {
		return [...this.#n()].map(([e, t]) => ({
			name: `XAU_trades_${e}.json`,
			url: `/api/ref/XAU_trades_${e}.json?v=${[...t].map((e) => `${da(e.name).slice(4)}n${e.url.split(".").pop()}`).join("-")}`,
			bytes: [...t].reduce((e, t) => e + t.bytes, 0)
		}));
	}
	#r(e) {
		if (this.#e?.day === e && this.#e.v === this.#i(e)) return this.#e.d;
		let t = this.c.body(e);
		if (!t) return null;
		let n = JSON.parse(t.toString()), r = 0, i = {
			...n,
			t: n.t.map((e) => r += e)
		};
		return this.#e = {
			day: e,
			v: this.#i(e),
			d: i
		}, i;
	}
	#i(e) {
		return this.c.files().find((t) => t.name.includes(e))?.url;
	}
	body(e) {
		let t = E(e), n = [], r = [], i = [], a = [], o = 0, s = 0;
		for (let c of [j(t), j(t + ua - la)]) {
			M(c) < Date.now() && this.c.short(c) && (s = 1);
			let l = this.#r(c);
			if (l) for (let s = 0; s < l.t.length; s++) l.t[s] >= t && T(l.t[s]) === e && (n.push(l.t[s] - o), o = l.t[s], r.push(l.p[s]), i.push(l.q[s]), a.push(l.s[s]));
		}
		return n.length ? Buffer.from(JSON.stringify({
			priceScale: 10,
			holes: s,
			t: n,
			p: r,
			q: i,
			s: a
		})) : null;
	}
	saved() {
		return this.c.saved(), this.files();
	}
	#a(e) {
		let t = j(Date.now()), n = [];
		for (let r of this.files()) {
			let i = da(r.name), a = r.url.split("v=")[1].split("-").map((n) => n.startsWith(t.slice(4)) ? `r${e}` : n).join("-");
			this.#t.get(i) !== a && (this.#t.size && n.push(i), this.#t.set(i, a));
		}
		n.length && this.onHeal(n);
	}
	attach(e, t) {
		let n = 0, r = setInterval(() => this.#a(n), 3e3), i = this.c.attach({
			end: () => e.end?.(),
			send: (t, r) => {
				if (t === "status") {
					n = r.rev ?? n, this.msg = r.msg;
					let i = r.state === "live" && !T(Date.now());
					return e.send(t, {
						...r,
						msg: i ? "Binance 已接上・期貨休市中，這段時間的成交不收，開盤自動繼續" : r.msg.replaceAll("幣安", "Binance")
					});
				}
				let i = 0;
				for (; i < r.t.length && T(r.t[i]);) i++;
				if (i === r.t.length) return e.send(t, r);
				let a = {
					t: [],
					p: [],
					q: [],
					s: []
				};
				for (let e = 0; e < r.t.length; e++) if (T(r.t[e])) for (let t of "tpqs") a[t].push(r[t][e]);
				a.t.length && e.send(t, a);
			}
		}, t);
		return () => {
			clearInterval(r), i();
		};
	}
	stop() {
		this.c.stop(), this.#e = null, this.#t.clear();
	}
}, to = () => {
	let e = 0x811c9dc5, t = 0, n = {
		update(r) {
			for (let t = 0; t < r.length; t++) e = Math.imul(e ^ r[t], 16777619);
			return t += r.length, n;
		},
		digest: () => `${e >>> 0}.${t}`
	};
	return n;
}, no = 10, ro = (e) => Math.round(e * 1e3) / 1e3, io = 6e4, ao = 5e3, oo = 3e5;
function so(e, t, n) {
	let r = [], i = t;
	for (let t of e) t - i > oo && r.push([i, t]), i = t;
	return n - i > oo && r.push([i, n + 1]), r;
}
function co(e, t) {
	if (!t.length) return e;
	let n = {
		t: [],
		p: [],
		q: [],
		s: []
	}, r = 0;
	for (let i = 0; i < e.t.length; i++) {
		for (; r < t.length && e.t[i] >= t[r][1];) r++;
		if (!(r < t.length && e.t[i] > t[r][0])) for (let t of "tpqs") n[t].push(e[t][i]);
	}
	return n;
}
var F = (e) => {
	let t = [...e].sort((e, t) => e - t);
	return t[t.length >> 1];
}, lo = class {
	constructor() {
		this.meds = [], this.min = NaN, this.cur = [];
	}
	at(e) {
		let t = Math.floor(e / io);
		if (t !== this.min) {
			if (this.val = void 0, this.cur.length) {
				this.meds.push(F(this.cur)), this.meds.length > 10 && this.meds.shift();
				let e = this.meds.length;
				if (e > 3) {
					let t = F(this.meds.slice(0, -2)), n = this.meds[e - 1] - t, r = this.meds[e - 2] - t;
					Math.abs(n) > 2 && Math.abs(r) > 2 && Math.sign(n) === Math.sign(r) && Math.abs(n - r) < 1.5 && (this.meds = this.meds.slice(-2));
				}
			}
			this.cur = [], this.min = t;
		}
		return this.meds.length ? this.val ??= F(this.meds) : this.cur.length ? F(this.cur) : NaN;
	}
	add(e) {
		this.cur.push(e);
	}
}, uo = class e {
	constructor() {
		this.px = NaN, this.lo = {
			t: [],
			p: [],
			h: 0
		}, this.hi = {
			t: [],
			p: [],
			h: 0
		}, this.b = /* @__PURE__ */ new Map();
	}
	save() {
		return {
			px: this.px,
			b: [...this.b].map(([e, t]) => [e, t.cur.length ? [...t.meds, F(t.cur)].slice(-10) : t.meds])
		};
	}
	static from(t) {
		let n = new e();
		if (t) {
			n.px = t.px ?? NaN;
			for (let [e, r] of t.b ?? []) {
				let t = new lo();
				t.meds = [...r], n.b.set(e, t);
			}
		}
		return n;
	}
	#e(e, t) {
		this.px = t, this.#t(this.lo, e, t, 1), this.#t(this.hi, e, t, -1);
	}
	#t(e, t, n, r) {
		for (; e.t.length > e.h && (e.p[e.t.length - 1] - n) * r >= 0;) e.t.pop(), e.p.pop();
		e.t.push(t), e.p.push(n), this.#n(e, t);
	}
	#n(e, t) {
		for (; e.h < e.t.length - 1 && e.t[e.h] < t - ao;) e.h++;
		e.h > 5e3 && (e.t = e.t.slice(e.h), e.p = e.p.slice(e.h), e.h = 0);
	}
	#r(e, t, n) {
		if (!(this.px > 0)) return NaN;
		let r = this.b.get(e);
		r || this.b.set(e, r = new lo());
		let i = r.at(t), a = n - this.px;
		Number.isNaN(i) && (i = a), r.add(a), this.#n(this.lo, t), this.#n(this.hi, t);
		let o = Math.min(this.px, this.lo.p[this.lo.h] ?? this.px), s = Math.max(this.px, this.hi.p[this.hi.h] ?? this.px);
		return Math.round(Math.min(s, Math.max(o, n - i)) * 10);
	}
	run(e, t) {
		let n = {
			t: [],
			p: [],
			q: [],
			s: []
		}, r = t.map(() => 0), i = 0, a = NaN, o = /* @__PURE__ */ new Map(), s = e.t.length;
		!(this.px > 0) && s && (this.px = e.p[0]);
		let c = (e, t, r, i) => {
			n.t.push(e), n.p.push(t / 10), n.q.push(r), n.s.push(i);
		};
		for (;;) {
			let l = -1, u = i < s ? e.t[i] : 1e400;
			for (let e = 0; e < t.length; e++) {
				let n = t[e][1].t[r[e]];
				n < u && (u = n, l = e);
			}
			if (u === 1e400) break;
			let d = Math.floor(u / 1e3);
			if (d !== a && (a = d, o.clear()), l < 0) {
				let t = Math.sign(e.s[i]), r = 0;
				do {
					let a = Math.round(e.p[i] * 10);
					c(u, a, e.q[i], r ? t * 2 : t), this.#e(u, e.p[i]), !r && e.q[i] < no && !(i + 1 < s && e.t[i + 1] === u && e.s[i + 1] === t * 2) && o.set(a * t, n.t.length - 1), i++, r++;
				} while (i < s && e.t[i] === u && e.s[i] === t * 2);
				continue;
			}
			let [f, p] = t[l], m = r[l], h = p.s[m], g = [];
			for (; m < p.t.length && p.t[m] === u && p.s[m] === h && (!p.g || p.g[m] === p.g[r[l]]); m++) {
				let e = this.#r(f, u, p.p[m]);
				if (Number.isNaN(e)) continue;
				let t = g[g.length - 1];
				t && t[0] === e ? t[1] += p.q[m] : g.push([e, p.q[m]]);
			}
			if (r[l] = m, g.length === 1 && g[0][1] < no) {
				let [e, t] = g[0], r = o.get(e * h);
				if (r !== void 0 && n.q[r] + t < no) {
					n.q[r] = ro(n.q[r] + t);
					continue;
				}
				o.set(e * h, n.t.length);
			}
			g.forEach(([e, t], n) => c(u, e, ro(t), n ? h * 2 : h));
		}
		return n;
	}
}, I = 36e5, es = 864e5, ts = 6e4, ns = 3e3, rs = (e) => new Promise((t) => setTimeout(t, e)), is = (e, t) => {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = n + r >> 1;
		e[i] < t ? n = i + 1 : r = i;
	}
	return n;
}, as = (e) => new Date(e).toISOString().slice(0, 10), os = () => ({
	t: [],
	p: [],
	q: [],
	s: []
}), ss = (e, t = os()) => {
	for (let [, n, r, i, a] of e) {
		let e = t.t.length - 1;
		e >= 0 && t.t[e] === n && t.p[e] === r && t.s[e] === a ? t.q[e] = Math.round((t.q[e] + i) * 1e6) / 1e6 : (t.t.push(n), t.p.push(r), t.q.push(i), t.s.push(a));
	}
	return t;
}, cs = class {
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Set();
	#n = /* @__PURE__ */ new Map();
	#r = 0;
	#i = [];
	#a = 0;
	#o = 0;
	#s = null;
	#c = [];
	#l = !1;
	#u = 0;
	#d = !1;
	#f = 0;
	#p = null;
	#m = !1;
	#h = 0;
	#g = /* @__PURE__ */ new Set();
	constructor(e, { keepDays: t = 4, fetcher: n = (...e) => fetch(...e), Socket: r = globalThis.WebSocket, now: i = () => Date.now(), onRows: a = () => {}, onHeal: o = () => {}, onState: s = () => {}, auditMs: c = 3e5, deadMs: l = 45e3, fillMs: u = 6e5, wait: d = rs } = {}) {
		Object.assign(this, {
			dir: e,
			keepDays: t,
			fetcher: n,
			Socket: r,
			now: i,
			onRows: a,
			onHeal: o,
			onState: s,
			auditMs: c,
			deadMs: l,
			fillMs: u,
			wait: d,
			state: "idle",
			ready: !1
		});
	}
	get running() {
		return !!this.#o;
	}
	get id() {
		return this.constructor.id;
	}
	get label() {
		return this.constructor.label;
	}
	get lastMs() {
		return this.#a;
	}
	#_(e) {
		return S(this.dir, `${this.id}_${e}.json`);
	}
	#v() {
		let e = Math.floor(this.now() / 6e4);
		return e !== this.wantK && (this.wantK = e, this.wantV = this.#y()), this.wantV;
	}
	#y() {
		let e = "", t = this.now(), n = [];
		for (; n.length <= this.keepDays;) {
			let r = T(t);
			r && r !== e && (e = r, n.unshift(r)), t -= I;
		}
		return n;
	}
	holes() {
		return this.#i.filter((e) => {
			for (let t = e.a; t < e.b; t += 6e4) if (T(t)) return e.b - e.a > 2e3;
			return !1;
		}).map((e) => [e.a, e.b]);
	}
	filling(e) {
		let t = E(e), n = this.now();
		return this.#o ? this.#m ? this.#g.has(e) || n - this.#h < 18e4 && this.holes().some(([e, n]) => n > t && e < t + es) : n - this.#h < 6e4 : !1;
	}
	day(e) {
		return this.load(), this.#e.get(e) ?? this.#b(e) ?? os();
	}
	ver(e) {
		this.load();
		let t = this.#e.get(e);
		return t ? `${t.t.length}.${t.t[t.t.length - 1] ?? 0}.${t.fix ?? 0}` : (!this.vers?.has(e) && m(this.#_(e)) && this.#b(e), this.vers?.get(e) ?? "0");
	}
	#b(e) {
		try {
			let t = JSON.parse(h(this.#_(e), "utf8")), n = t.t.length;
			if (t.p.length !== n || t.q.length !== n || t.s.length !== n) return null;
			let r = 0, i = {
				t: t.t.map((e) => r += e),
				p: t.p.map((e) => e / 1e3),
				q: t.q,
				s: t.s,
				upto: t.upto,
				holes: t.holes ?? [],
				ids: t.ids ?? [],
				floor: t.floor ?? 0,
				fix: t.fix ?? 0
			};
			return (this.vers ??= /* @__PURE__ */ new Map()).set(e, `${n}.${r}.${i.fix}`), i;
		} catch {
			return null;
		}
	}
	load() {
		if (this.#l) return;
		this.#l = !0;
		let e = this.#v();
		this.#a = E(e[0]);
		let t = [];
		for (let n of e) {
			let e = E(n), r = m(this.#_(n)) ? this.#b(n) : null;
			if (r) e > this.#a && this.#C(this.#a, e, t.filter((e) => e[1] === this.#a).map((e) => e[0])), t = r.ids, this.#i.push(...r.holes), this.#a = Math.max(this.#a, r.upto), this.#n = new Map(r.ids), this.#r = r.floor, this.#e.set(n, r);
			else if (m(this.#_(n))) try {
				v(this.#_(n), `${this.#_(n)}.bad-${this.now()}`);
			} catch {}
		}
		this.#x();
	}
	#x() {
		let e = [...this.#e.keys()].sort().slice(-2);
		for (let t of this.#e.keys()) !e.includes(t) && !this.#t.has(t) && this.#e.delete(t);
	}
	#S(e) {
		let t = this.#e.get(e);
		return t || (t = m(this.#_(e)) && this.#b(e) || {
			...os(),
			upto: 0,
			holes: [],
			ids: [],
			fix: 0
		}, this.#e.set(e, t)), t;
	}
	#C(e, t, n = []) {
		this.#h = this.now();
		let r = null, i = (e) => {
			r !== null && e > r && this.#i.push({
				a: r,
				b: e,
				x: n
			}), r = null;
		};
		for (let n = e; n < t; n = (Math.floor(n / 6e4) + 1) * 6e4) T(n) ? r ??= n : i(n);
		i(t);
	}
	save(e = !1) {
		if (!this.#t.size) return;
		this.dir;
		let t = [...this.#e.keys()].sort(), n = t[t.length - 1];
		for (let t of [...this.#t].sort().slice(0, e ? 1 : void 0)) {
			let e = this.#e.get(t), r = E(t), i = r + es, a = this.#_(t), o = `${a}.${process.pid}.tmp`;
			if (!e) {
				this.#t.delete(t);
				continue;
			}
			let s = 0, c = {
				source: `${this.label} trades`,
				unit: "oz",
				t: e.t.map((e) => {
					let t = e - s;
					return s = e, t;
				}),
				p: e.p.map((e) => Math.round(e * 1e3)),
				q: e.q,
				s: e.s,
				upto: Math.min(i, Math.max(r, this.#a)),
				holes: this.#i.filter((e) => e.b > r && e.a < i).map((e) => ({
					a: Math.max(r, e.a),
					b: Math.min(i, e.b),
					x: e.x
				})),
				...t === n ? this.#E(ns) : {
					ids: [],
					floor: 0
				},
				fix: e.fix ?? 0
			};
			try {
				g(o, JSON.stringify(c)), v(o, a), this.#t.delete(t), (this.vers ??= /* @__PURE__ */ new Map()).set(t, this.ver(t));
			} catch {
				try {
					y(o);
				} catch {}
			}
		}
		this.#x();
		let r = this.#v()[0];
		try {
			for (let e of b(this.dir)) {
				let t = RegExp(`^${this.id}_(\\d{8})\\.json$`).exec(e);
				t && t[1] < r && y(S(this.dir, e));
			}
		} catch {}
	}
	#w(e, t = !1) {
		if (!e.length) return;
		let n = /* @__PURE__ */ new Set();
		for (let t = 0, r; t < e.length; t = r) {
			let i = T(e[t][1]);
			for (r = t + 1; r < e.length && T(e[r][1]) === i;) r++;
			if (!i || i < this.#v()[0]) continue;
			let a = this.#S(i), o = e.slice(t, r);
			if (n.add(i), this.#t.add(i), !a.t.length || o[0][1] >= a.t[a.t.length - 1]) ss(o, a);
			else {
				let e = ss(o), t = os(), n = is(a.t, e.t[0]), r = 0, i = {
					t: a.t.splice(n),
					p: a.p.splice(n),
					q: a.q.splice(n),
					s: a.s.splice(n)
				};
				for (n = 0; n < i.t.length || r < e.t.length;) {
					let a = r >= e.t.length || n < i.t.length && i.t[n] <= e.t[r], o = a ? i : e, s = a ? n++ : r++;
					t.t.push(o.t[s]), t.p.push(o.p[s]), t.q.push(o.q[s]), t.s.push(o.s[s]);
				}
				for (let e of "tpqs") for (let n of t[e]) a[e].push(n);
				a.fix = (a.fix ?? 0) + 1;
			}
		}
		return this.onRows(e, t), n;
	}
	#T(e, t) {
		let n = 0;
		for (; n < e.length && e[n][1] < t;) n++;
		let r = n ? this.#w(e.slice(0, n), !0) : null;
		this.#w(e.slice(n)), r?.size && this.onHeal([...r]);
	}
	#E(e) {
		let t = [...this.#n].sort((e, t) => e[1] - t[1]);
		return t.length > e ? {
			ids: t.slice(-e),
			floor: Math.max(this.#r, t[t.length - e][1] + 1)
		} : {
			ids: t,
			floor: this.#r
		};
	}
	#D(e) {
		let t = [];
		for (let n of e) this.#n.has(n[0]) || n[1] < this.#r && n[1] < this.#a || (this.#n.set(n[0], n[1]), t.push(n));
		if (this.#n.size > ts * 1.5) {
			let e = this.#E(ts);
			this.#n = new Map(e.ids), this.#r = e.floor;
		}
		return t;
	}
	live(e) {
		if (this.#p) {
			this.#p.push(...e);
			return;
		}
		let t = this.jump?.(e) ?? 0;
		t ? (this.live(e.slice(0, t)), this.live(e.slice(t))) : (e = this.#D(e)).length && (e.sort((e, t) => e[1] - t[1]), this.gapBefore?.(e[0]) && (this.#C(this.#a, Math.max(this.#a + 1, e[0][1]), this.#O(e, this.#a, e[0][1])), this.#u = 0), this.#w(e), this.#a = Math.max(this.#a, e[e.length - 1][1]), this.mark?.(e[e.length - 1]));
	}
	#O(e, ...t) {
		return [...e.filter((e) => t.includes(e[1])).map((e) => e[0]), ...[...this.#n].filter(([, e]) => t.includes(e)).map(([e]) => e)];
	}
	async get(e, { tries: t = 4, raw: n = !1 } = {}) {
		let r = this.#o, i = 0;
		for (let a = 0;; a++) {
			if (!r || r !== this.#o) throw Error("stopped");
			try {
				let t = await this.fetcher(e, { signal: AbortSignal.timeout(3e4) });
				if (t.status === 429 || t.status === 403 || t.status === 418) {
					if (++i > 8) throw Object.assign(/* @__PURE__ */ Error("被限流"), { stop: !0 });
					await this.wait(Math.min(120, Number(t.headers.get("retry-after")) || 3 * i) * 1e3), a--;
					continue;
				}
				if (n && t.status === 404) return null;
				if (!t.ok) throw Error(`HTTP ${t.status}`);
				let o = Buffer.from(await t.arrayBuffer());
				if (r !== this.#o) throw Error("stopped");
				return n ? o : JSON.parse(o.toString());
			} catch (e) {
				if (r !== this.#o || e.stop || a >= t - 1) throw e;
				await this.wait(800 * 2 ** a);
			}
		}
	}
	start() {
		if (this.#o) return;
		this.load(), this.#o = Date.now() + Math.random();
		let e = this.#o;
		this.#f = 0, this.ready = !1, this.#m = !1, this.#h = this.now(), this.#g = /* @__PURE__ */ new Set(), this.#A(e);
		let t = (e, t) => {
			let n = setInterval(t, e);
			n.unref?.(), this.#c.push(n);
		};
		t(12e4, () => {
			this.saving = !0;
		}), t(this.auditMs, () => void this.#M(e)), t(1e3, () => {
			this.saving && (this.save(!0), this.#t.size || (this.saving = !1)), this.now() >= this.#u && this.#N(e);
		});
	}
	stop() {
		if (this.#o) {
			this.#o = 0;
			for (let e of this.#c) clearInterval(e);
			this.#c = [];
			try {
				this.#s?.close();
			} catch {}
			this.#s = null, this.save(), this.#e.clear(), this.#n.clear(), this.#r = 0, this.#i = [], this.#l = !1, this.#a = 0, this.#k("idle");
		}
	}
	#k(e) {
		this.state !== e && (this.state = e, this.onState(this));
	}
	async #A(e) {
		for (; e === this.#o;) {
			try {
				if (this.#k("connecting"), await this.prepare?.(), e !== this.#o) return;
				await this.#j(e);
			} catch {}
			if (e !== this.#o) return;
			this.ready = !0, this.#k("down"), this.#f++, await this.wait([
				1,
				2,
				5,
				10,
				20,
				30
			][Math.min(this.#f - 1, 5)] * 1e3);
		}
	}
	#j(e) {
		return new Promise((t) => {
			let n = this.#s = new this.Socket(this.wsUrl), r = this.now(), i = !1, a = !1, o = r;
			this.#p = [];
			let s = () => {
				if (!i) {
					i = !0, clearInterval(l), this.#s === n && (this.#s = null, this.#p = null);
					try {
						n.close();
					} catch {}
					t();
				}
			}, c = async () => {
				let t = (await this.recent()).sort((e, t) => e[1] - t[1]);
				if (i || e !== this.#o) return;
				let n = [...t, ...this.#p].sort((e, t) => e[1] - t[1]), r = t.some((e) => this.#n.has(e[0])) || t.length && t[0][1] <= this.#a;
				this.#p = null;
				let a = this.#D(n).filter((e) => r ? !0 : e[1] >= this.#a), o = this.#a;
				if (!r && t.length) {
					let e = this.#a, n = t[0][1];
					this.#C(e, n, this.#O(a, e, n)), this.#u = 0;
				}
				!t.length && this.quietFrom?.() > this.#a && (this.#C(this.#a, this.quietFrom()), this.#a = this.quietFrom(), this.#u = 0), a.length ? (this.#T(a, o), this.#a = Math.max(this.#a, a[a.length - 1][1]), this.mark?.(a[a.length - 1])) : t.length && this.mark?.(t[t.length - 1]), this.#f = 0, this.ready = this.#m = !0, this.auditFrom = this.now(), this.#k("live");
			}, l = setInterval(() => {
				if (e !== this.#o || this.now() - r > this.deadMs || this.kick || this.#p && this.now() - o > this.deadMs) return this.kick = !1, s();
				this.stale?.() && s();
			}, 1e3);
			l.unref?.();
			let u = this.ping ? setInterval(() => {
				if (i) return clearInterval(u);
				try {
					n.send(this.ping);
				} catch {}
			}, 2e4) : 0;
			u?.unref?.(), n.onopen = () => {
				for (let e of this.sub()) n.send(JSON.stringify(e));
			}, n.onmessage = (t) => {
				if (r = this.now(), i || e !== this.#o) return;
				let n;
				try {
					n = JSON.parse(t.data);
				} catch {
					return;
				}
				!a && this.ok(n) && (a = !0, c().catch(s));
				let o = this.parse(n);
				o?.length && this.live(o);
			}, n.onerror = s, n.onclose = s;
		});
	}
	async #M(e) {
		if (!(this.state !== "live" || this.#p)) try {
			let t = this.now(), n = (await this.recent(this.auditFrom - 1e4)).sort((e, t) => e[1] - t[1]);
			if (e !== this.#o || this.#p || this.state !== "live" || (this.auditFrom = t, !n.length)) return;
			let r = this.#a;
			!n.some((e) => this.#n.has(e[0])) && n[0][1] > r && (this.#C(r, n[0][1], this.#O(n, r, n[0][1])), this.#u = 0);
			let i = this.#D(n);
			i.filter((e) => e[1] < t - 5e3).length >= 20 && (this.kick = !0), i.length && (this.#T(i, this.#a), this.#a = Math.max(this.#a, i[i.length - 1][1]), this.mark?.(i[i.length - 1]));
		} catch {}
	}
	async #N(e) {
		if (this.#d || e !== this.#o || this.#p) return;
		let t = E(this.#v()[0]);
		if (this.#i = this.#i.filter((e) => e.b > t && e.b > e.a), !this.#i.length) {
			this.#u = this.now() + this.fillMs;
			return;
		}
		this.#d = !0, this.#u = this.now() + this.fillMs;
		let n = this.#g = /* @__PURE__ */ new Set();
		try {
			for (let r of [...this.#i].sort((e, t) => t.a - e.a)) {
				r.a = Math.max(r.a, t);
				try {
					for await (let { rows: t, upto: i } of this.range(r.a, r.b)) {
						if (e !== this.#o) return;
						let a = new Set(r.x), o = this.now() - 2 * I, s = t.filter((e) => e[1] >= r.a && e[1] <= r.b && !a.has(e[0]) && !this.#n.has(e[0])).sort((e, t) => e[1] - t[1]);
						for (let e of s) e[1] >= o && this.#n.set(e[0], e[1]);
						r.a < o && (this.#r = Math.max(this.#r, Math.min(o, i + 1)));
						for (let e of this.#w(s, !0) ?? []) n.add(e);
						let c = s.filter((e) => e[1] === i).map((e) => e[0]);
						c.length && (r.x = [...r.x, ...c]);
						for (let e = r.a; e <= i; e += I) {
							let t = T(e);
							t && this.#e.has(t) && this.#t.add(t);
						}
						i > r.a && (this.#h = this.now()), r.a = i, r.a >= r.b && (this.#i = this.#i.filter((e) => e !== r)), this.#x(), await rs(0);
					}
				} catch {
					if (e !== this.#o) return;
				}
			}
		} finally {
			if (this.#d = !1, e === this.#o) {
				this.saving = !0;
				let e = [...n];
				e.length && this.onHeal(e), n.clear();
			}
		}
	}
}, ls = class e extends cs {
	static id = "okx";
	static label = "OKX";
	wsUrl = "wss://ws.okx.com/ws/v5/business";
	ping = "ping";
	#e = 0;
	#t = 0;
	static rest = "https://www.okx.com/api/v5/market/history-trades?instId=XAU-USDT-SWAP";
	static row = (e) => [
		String(e.tradeId),
		Number(e.ts),
		Number(e.px),
		Math.round(Number(e.sz)) / 1e3,
		e.side === "buy" ? 1 : -1
	];
	sub() {
		return [{
			op: "subscribe",
			args: [{
				channel: "trades-all",
				instId: "XAU-USDT-SWAP"
			}]
		}];
	}
	ok(e) {
		return e.event === "subscribe";
	}
	parse(t) {
		return t.arg?.channel === "trades-all" && t.data ? t.data.map(e.row).sort((e, t) => e[0] - t[0]) : null;
	}
	gapBefore(e) {
		return this.#e > 0 && Number(e[0]) > this.#e + 1;
	}
	jump(e) {
		for (let t = 1; t < e.length; t++) if (Number(e[t][0]) > Number(e[t - 1][0]) + 1) return t;
		return 0;
	}
	mark(e) {
		this.#e = Math.max(this.#e, Number(e[0]));
	}
	async #n(t) {
		let n = (this.#t = Math.max(this.now(), this.#t + 125)) - this.now();
		n > 0 && await this.wait(n);
		let r = await this.get(`${e.rest}&limit=100${t}`);
		if (r.code !== "0") throw Error(r.msg);
		return r.data.map(e.row).sort((e, t) => e[0] - t[0]);
	}
	async recent() {
		let e = await this.#n("");
		for (let t = 0; t < 9 && e.length && e[0][1] > this.lastMs; t++) {
			let t = await this.#n(`&after=${e[0][0]}`);
			if (!t.length) break;
			e = [...t, ...e];
		}
		return this.#e = Math.max(this.#e, Number(e[e.length - 1]?.[0] ?? 0)), e;
	}
	async *range(e, t) {
		for (; t - e > 2 * I;) {
			let n = as(e + 8 * I), r = Date.parse(n) + es - 8 * I;
			if (r > this.now() - 2 * I) break;
			let i = await this.get(`https://static.okx.com/cdn/okex/traderecords/trades/daily/${n.replace(/-/g, "")}/XAU-USDT-SWAP-trades-${n}.zip`, {
				raw: !0,
				tries: 2
			}).catch(() => null);
			if (!i) break;
			let a = ln(i).toString().split("\n"), o = a[0].split(","), [s, c, l, u, d] = [
				"trade_id",
				"side",
				"price",
				"size",
				"created_time"
			].map((e) => o.findIndex((t) => t.includes(e))), f = [];
			for (let n = 1; n < a.length; n++) {
				let r = a[n].split(","), i = Number(r[d]);
				i >= e && i <= t && f.push([
					r[s],
					i,
					Number(r[l]),
					Math.round(Number(r[u])) / 1e3,
					r[c].toLowerCase() === "buy" ? 1 : -1
				]);
			}
			f.sort((e, t) => e[0] - t[0]);
			let p = Math.min(t, r - 1);
			if (yield {
				rows: f,
				upto: p
			}, p >= t) return;
			e = r;
		}
		let n = async (e) => Number((await this.#n(`&type=2&after=${e}`)).pop()?.[0] ?? 0), r = await n(e), i = await n(t + 1);
		if (!i) throw Error("沒有資料");
		for (let e = r; e < i;) {
			let n = await Promise.all(Array.from({ length: Math.min(8, Math.ceil((i - e) / 100)) }, (t, n) => this.#n(`&after=${Math.min(i, e + (n + 1) * 100) + 1}`))), r = [...new Map(n.flat().map((e) => [e[0], e])).values()].filter((t) => +t[0] > e && +t[0] <= i).sort((e, t) => e[0] - t[0]), a = 0;
			for (; a < r.length && Number(r[a][0]) === e + 1 + a;) a++;
			if (!a) throw Error("少號");
			let o = r.slice(0, a);
			e += a, yield {
				rows: o,
				upto: e >= i ? t : Math.min(t, o[a - 1][1])
			};
		}
		r >= i && (yield {
			rows: [],
			upto: t
		});
	}
}, us = class extends cs {
	static id = "bybit";
	static label = "Bybit";
	wsUrl = "wss://stream.bybit.com/v5/public/linear";
	ping = "{\"op\":\"ping\"}";
	sub() {
		return [{
			op: "subscribe",
			args: ["publicTrade.XAUUSDT"]
		}];
	}
	ok(e) {
		return e.op === "subscribe" && e.success;
	}
	parse(e) {
		return e.topic === "publicTrade.XAUUSDT" ? e.data.map((e) => [
			e.i,
			Number(e.T),
			Number(e.p),
			Number(e.v),
			e.S === "Buy" ? 1 : -1
		]) : null;
	}
	async recent() {
		let e = await this.get("https://api.bybit.com/v5/market/recent-trade?category=linear&symbol=XAUUSDT&limit=1000");
		if (e.retCode !== 0) throw Error(e.retMsg);
		return e.result.list.map((e) => [
			e.execId,
			Number(e.time),
			Number(e.price),
			Number(e.size),
			e.side === "Buy" ? 1 : -1
		]).reverse();
	}
	async *range(e, t) {
		for (;;) {
			let n = as(e), r = Date.parse(n) + es;
			if (r > this.now() - +I) return;
			let i = await this.get(`https://public.bybit.com/trading/XAUUSDT/XAUUSDT${n}.csv.gz`, {
				raw: !0,
				tries: 2
			});
			if (!i) return;
			let a = rt(i).toString().split("\n"), o = a[0].split(","), [s, c, l, u, d] = [
				"timestamp",
				"side",
				"size",
				"price",
				"trdMatchID"
			].map((e) => o.indexOf(e)), f = [];
			for (let n = 1; n < a.length; n++) {
				let r = a[n].split(",");
				if (r.length < 5) continue;
				let i = Math.round(Number(r[s]) * 1e3);
				i >= e && i <= t && f.push([
					r[d],
					i,
					Number(r[u]),
					Number(r[l]),
					r[c] === "Buy" ? 1 : -1
				]);
			}
			let p = Math.min(t, r);
			if (yield {
				rows: f,
				upto: p
			}, e = p, p >= t) return;
		}
	}
}, ds = class e extends cs {
	static id = "coinbase";
	static label = "Coinbase";
	wsUrl = "wss://advanced-trade-ws.coinbase.com";
	#e = "";
	#t = "";
	#n = 0;
	static api = "https://api.coinbase.com/api/v3/brokerage/market/products";
	static row = (e) => [
		String(e.trade_id),
		Date.parse(e.time),
		Number(e.price),
		Number(e.size),
		e.side === "BUY" ? -1 : 1
	];
	get product() {
		return this.#e;
	}
	async #r() {
		let t = await this.get(`${e.api}?product_type=FUTURE&limit=1000`);
		this.#n = this.now();
		let n = t.products.filter((e) => /^GOL-/.test(e.product_id) && Number(e.future_product_details?.contract_size) === 1 && Date.parse(e.future_product_details.contract_expiry) > this.now() + I).sort((e, t) => (Number(t.volume_24h) || 0) - (Number(e.volume_24h) || 0));
		if (!n.length) throw Error("沒有黃金合約");
		return n[0].product_id;
	}
	async prepare() {
		this.#e = this.#t || await this.#r(), this.#t = "";
	}
	stale() {
		return this.now() - this.#n > 6 * I && (this.#n = this.now(), this.#r().then((e) => {
			e !== this.#e && (this.#t = e);
		}, () => {})), !!this.#t;
	}
	sub() {
		return [{
			type: "subscribe",
			product_ids: [this.#e],
			channel: "market_trades"
		}, {
			type: "subscribe",
			channel: "heartbeats"
		}];
	}
	ok(e) {
		return e.channel === "subscriptions" || e.channel === "market_trades";
	}
	parse(t) {
		return t.channel === "market_trades" ? t.events.flatMap((t) => t.trades.filter((e) => e.product_id === this.#e).map(e.row)).reverse() : null;
	}
	async #i(t, n) {
		return (await this.get(`${e.api}/${this.#e}/ticker?limit=1000&start=${Math.floor(t / 1e3)}&end=${Math.ceil(n / 1e3)}`)).trades.map(e.row).reverse();
	}
	quietFrom() {
		return this.now() - 2 * I;
	}
	async recent(e = this.lastMs - 5e3) {
		let t = this.now();
		return this.#i(Math.max(Math.min(e, this.lastMs - 5e3), t - 2 * I), t + 5e3);
	}
	async *range(e, t) {
		let n = 2 * I;
		for (; e < t;) {
			let r = Math.min(t, e + n), i = await this.#i(e, r + 1e3);
			i.length >= 1e3 && n > 4e3 ? n = Math.floor(n / 2) : (yield {
				rows: i.filter((t) => t[1] >= e && t[1] <= r),
				upto: r
			}, e = r, i.length < 400 && (n = Math.min(4 * I, n * 2)));
		}
	}
}, L = 864e5, ec = (e) => new Promise((t) => setTimeout(t, e)), tc = (e, t) => {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = n + r >> 1;
		e[i] < t ? n = i + 1 : r = i;
	}
	return n;
}, nc = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, rc = (e, t) => {
	for (let n of "tpqs") for (let r of t[n]) e[n].push(r);
}, R = () => ({
	t: [],
	p: [],
	q: [],
	s: []
}), ic = (e) => {
	let t = JSON.parse(e.toString()), n = 0;
	return {
		...t,
		t: t.t.map((e) => n += e),
		p: t.p.map((e) => e / 10)
	};
}, ac = class {
	#e = /* @__PURE__ */ new Set();
	#t = /* @__PURE__ */ new Map();
	#n = {
		state: "idle",
		msg: ""
	};
	#r = {
		state: "idle",
		msg: ""
	};
	#i = null;
	#a = 0;
	#o = !1;
	#s = !1;
	#c = R();
	#l = [];
	#u = new uo();
	#d = 0;
	#f = [];
	#p = 0;
	#m = /* @__PURE__ */ new Set();
	#h = 0;
	#g = 0;
	#_ = 0;
	#v = 0;
	#y = 0;
	#b = 0;
	#x = /* @__PURE__ */ new Set();
	#S = /* @__PURE__ */ new Set();
	#C = !0;
	constructor(e, { idleMs: t = 6e5, settleMs: n = 2e4, now: r = () => Date.now(), base: i = {}, venue: a = {}, Venues: o = [
		ls,
		us,
		ds
	], tickMs: s = 250, lazyMs: c = 3e5, soonMs: l = 5e3, lateMs: u = 3e3, gapMs: d = 12e4, quietMs: f = 65e3, cfd: p = null, Base: m = er, thin: h = !1 } = {}) {
		Object.assign(this, {
			dir: e,
			mixDir: S(e, "mix"),
			idleMs: t,
			settleMs: n,
			now: r,
			tickMs: s,
			lazyMs: c,
			soonMs: l,
			lateMs: u,
			gapMs: d,
			quietMs: f,
			cfd: p,
			thin: h,
			always: !1,
			boot: nc(),
			rev: 0
		}), this.base = new m(e, {
			now: r,
			...i
		}), this.venues = o.map((t) => new t(S(e, "venues"), {
			now: r,
			...a,
			onRows: (e, n) => this.#V(t.id, e, n),
			onHeal: (e) => this.#R(e),
			onState: () => {
				this.#o && this.#G();
			}
		}));
	}
	#w(e) {
		return S(this.mixDir, `XAU_trades_${e}.json`);
	}
	files() {
		return this.base.files().map((e) => {
			let t = /\d{8}/.exec(e.name)[0], n = this.#D(t);
			return {
				...e,
				url: e.url.replace(/\?v=.*/, `?v=${this.cfd ? "c" : ""}${this.#O(t)}`),
				bytes: n || e.bytes,
				boot: this.#o ? this.boot : `${this.boot}-pre`,
				rev: this.rev,
				...this.thin && this.#E(t) ? { thin: 1 } : {}
			};
		});
	}
	#T() {
		return /補前面/.test(this.#r.msg ?? "") || this.base.files().some((e) => this.venues.some((t) => t.filling(/\d{8}/.exec(e.name)[0])));
	}
	#E(e) {
		return this.#C && this.#h >= 100 && this.#m.has(e) || this.#S.has(e) || this.venues.some((t) => t.filling(e));
	}
	#D(e) {
		try {
			return _(this.#w(e)).size;
		} catch {
			return 0;
		}
	}
	#O(e) {
		let t = this.#t.get(e);
		return t ? `${this.boot}.${this.rev}.${t.t.length}` : `${this.#D(e)}.${this.rev}`;
	}
	#k = /* @__PURE__ */ new Map();
	body(e) {
		if (!this.cfd) return this.#A(e);
		let t = this.#t.get(e);
		if (t?.t.length) return Buffer.from(this.#j(this.cfd.map(t)));
		let n = this.#A(e);
		if (!n) return n;
		let r = this.#k.get(e), i = `${this.cfd.d.cps.length}.${this.cfd.rev}`, a = to("md5").update(n).digest("hex");
		if (r && r[0] === a && (r[1] === i || E(e) + L < this.now() - 6e5)) return r[2];
		let o = Buffer.from(this.#j(this.cfd.map(ic(n))));
		return this.#k.set(e, [
			a,
			i,
			o
		]), this.#k.size > 8 && this.#k.delete([...this.#k.keys()].sort()[0]), o;
	}
	shifted() {
		this.#k.clear(), this.#o && (this.rev++, this.#G());
	}
	#A(e) {
		let t = this.#t.get(e);
		if (t?.t.length) return Buffer.from(this.#j(t));
		try {
			return h(this.#w(e));
		} catch {
			return this.base.body(e);
		}
	}
	saved() {
		let e = this.base.saved();
		return this.#M(), e.map((e) => {
			let t = /\d{8}/.exec(e.name)[0], n = this.#D(t);
			return n ? {
				...e,
				bytes: n,
				dir: this.mixDir
			} : {
				...e,
				dir: this.dir
			};
		});
	}
	#j(e) {
		let t = 0;
		return JSON.stringify({
			source: "Binance+OKX+Bybit+Coinbase trades",
			unit: "oz",
			priceScale: 10,
			events: 1,
			key: e.key,
			next: e.next,
			t: e.t.map((e) => {
				let n = e - t;
				return t = e, n;
			}),
			p: e.p.map((e) => Math.round(e * 10)),
			q: e.q,
			s: e.s
		});
	}
	#M() {
		for (let e of [...this.#x]) {
			let t = this.#t.get(e);
			this.#x.delete(e), t?.t.length && this.#N(e, t);
		}
		let e = [...this.#t.keys()].sort().slice(-2);
		for (let t of this.#t.keys()) e.includes(t) || this.#t.delete(t);
	}
	#N(e, t) {
		let n = this.#w(e), r = `${n}.${process.pid}.tmp`;
		try {
			this.mixDir, g(r, this.#j(t)), v(r, n);
		} catch {
			this.#x.add(e);
			try {
				y(r);
			} catch {}
		}
	}
	#P(e) {
		return `5|${this.base.files().find((t) => t.name.includes(e))?.url.split("v=")[1] ?? ""}|${this.venues.map((t) => t.ver(e)).join("|")}`;
	}
	#F(e, t) {
		let n = this.base.body(e);
		if (!n) return null;
		let r = uo.from(t), i = ic(n), a = this.venues.map((t) => [t.id, t.day(e)]), o = i.holes ? so(i.t, E(e), Math.max(0, ...a.map(([, e]) => e.t[e.t.length - 1] ?? 0))) : [], s = r.run(i, a.map(([e, t]) => [e, co(t, o)]));
		return s.next = r.save(), {
			d: s,
			m: r
		};
	}
	async #I(e) {
		this.#s = !0;
		try {
			let t = [], n = null;
			for (let r = 0; t = this.base.files().map((e) => /\d{8}/.exec(e.name)[0]), !(r >= t.length); r++) {
				let i = t[r];
				if (r !== t.length - 1) {
					let t = this.#P(i), r = null;
					try {
						r = JSON.parse(h(this.#w(i), "utf8"));
					} catch {}
					if (r?.key === t && r.next) {
						n = r.next, await ec(5);
						continue;
					}
					let a = this.#F(i, n);
					if (!a) continue;
					if (a.d.key = t, n = a.d.next, this.#N(i, a.d), this.#m.delete(i), this.#t.delete(i), await ec(30), e !== this.#a) return;
				} else this.#L(i, n);
			}
			if (!t.length) return;
			this.#o = !0, this.#v = this.now(), this.boot = nc(), this.rev = 0, this.#h = 0;
			try {
				for (let e of b(this.mixDir)) {
					let n = /^XAU_trades_(\d{8})\.json$/.exec(e);
					n && n[1] < t[0] && y(S(this.mixDir, e));
				}
			} catch {}
			this.#G();
		} finally {
			this.#s = !1;
		}
	}
	#L(e, t) {
		let n = this.#F(e, t);
		n && (n.d.from = t, this.#t.set(e, n.d), this.#u = n.m, this.#c = R(), this.#l = [], this.#m.delete(e), this.#d = Math.max(this.#d, n.d.t[n.d.t.length - 1] ?? 0), this.#x.add(e));
	}
	healed(e) {
		this.#C = !0, this.#h = Math.max(this.#h, 100), this.#R(e);
	}
	#R(e) {
		for (let t of e) this.#m.add(t);
		this.#g ? this.#h >= 100 && (this.#g = Math.min(this.#g, this.now() + this.soonMs)) : this.#g = this.now() + (this.#h >= 100 ? this.soonMs : this.lazyMs);
	}
	async #z(e) {
		if (!this.#o || this.#s || this.#r.state !== "live") return;
		let t = this.#h >= 100, n = !this.#T(), r = this.thin && this.#C && n ? Math.min(this.#b, this.gapMs) : this.#b;
		if (t && this.now() - this.#y < r) this.#g = this.#y + r, this.thin && (this.#g = Math.min(this.#g, this.now() + this.soonMs));
		else {
			this.#s = !0, this.#g = 0, t && (this.#b = this.now() - this.#y < 4 * Math.max(this.#b, this.gapMs) ? Math.min(this.#b * 2 || this.gapMs, this.gapMs * 8) : this.gapMs, this.#y = this.now(), this.#S = new Set(this.#m), n && (this.#C = !1)), this.#h = 0;
			try {
				let n = this.base.files().map((e) => /\d{8}/.exec(e.name)[0]), r = null, i = !1;
				for (let t = 0; t < n.length; t++) {
					let a = n[t];
					if (!this.#m.has(a)) {
						t < n.length - 1 && (r = this.#B(a));
						continue;
					}
					if (t === n.length - 1) {
						this.#H(!0), this.#L(a, r ?? this.#t.get(a)?.from), i = !0;
						break;
					}
					let o = this.#F(a, r);
					if (this.#m.delete(a), o && (o.d.key = this.#P(a), r = o.d.next, this.#N(a, o.d), this.#t.has(a) && this.#t.set(a, o.d), i = !0, await ec(30), e !== this.#a)) return;
				}
				this.#S.clear(), i && t && (this.rev++, this.#G());
			} finally {
				this.#s = !1, this.#S.clear();
			}
		}
	}
	#B(e) {
		let t = this.#t.get(e);
		if (t?.next) return t.next;
		try {
			return JSON.parse(h(this.#w(e), "utf8")).next ?? null;
		} catch {
			return null;
		}
	}
	#V(e, t, n) {
		if (n) {
			this.#C = !0;
			for (let e of t) T(e[1]) && (this.#h += e[3]);
			return;
		}
		if (!this.#o) return;
		let r = this.now(), i = /* @__PURE__ */ new Set();
		for (let n of t) {
			let t = T(n[1]);
			t && (n[1] < this.#d - this.lateMs ? (this.#h += n[3], i.add(t)) : this.#l.push([
				n[1],
				n[2],
				n[3],
				n[4],
				e,
				r
			]));
		}
		i.size && this.#R([...i]);
	}
	#H(e = !1) {
		if (!this.#o || this.#s && !e) return;
		let t = this.#c.t.length, n = this.now();
		if (!t && !this.#l.length) return;
		if (t) this.#v = n;
		else if (!e) {
			let e = n - this.#v;
			if (this.#r.state !== "live" || e > this.lateMs && e < this.quietMs) return;
		}
		let r = t ? this.#c.t[t - 1] : -1e400, i = [], a = [];
		for (let t of this.#l) (e || t[0] <= r || this.#r.state === "live" && n - t[5] >= 1e3 ? i : a).push(t);
		if (!t && !i.length) return;
		this.#l = a, i.sort((e, t) => e[0] - t[0]);
		let o = this.#d + 1, s = this.#c;
		this.#c = R();
		let c = /* @__PURE__ */ new Set();
		for (let e = 0; e < t; e++) s.t[e] < o && (s.t[e] < o - this.lateMs && (this.#h += s.q[e], c.add(T(s.t[e]))), s.t[e] = o);
		c.delete(""), c.size && this.#R([...c]);
		let l = new Map(this.venues.map((e) => [e.id, {
			...R(),
			g: []
		}]));
		for (let [e, t, n, r, a] of i) {
			let i = l.get(a);
			i.g.push(e), i.t.push(Math.max(e, o)), i.p.push(t), i.q.push(n), i.s.push(r);
		}
		let u = this.#u.run(s, [...l].filter(([, e]) => e.t.length));
		if (u.t.length) {
			this.#d = Math.max(this.#d, u.t[u.t.length - 1]);
			for (let e = 0, t; e < u.t.length; e = t) {
				let n = T(u.t[e]) || [...this.#t.keys()].sort().pop();
				for (t = e + 1; t < u.t.length && (T(u.t[t]) || n) === n;) t++;
				let r = this.#t.get(n), i = {
					t: u.t.slice(e, t),
					p: u.p.slice(e, t),
					q: u.q.slice(e, t),
					s: u.s.slice(e, t)
				};
				if (!r) {
					for (let [e, t] of this.#t) e < n && (t.next = this.#u.save(), this.#x.add(e));
					r = {
						...R(),
						from: this.#u.save()
					}, this.#t.set(n, r);
				}
				rc(r, i), r.next = null, this.#x.add(n);
				for (let e = 0, t; e < i.t.length; e = t) {
					for (t = Math.min(i.t.length, e + 2e4); t < i.t.length && i.t[t] === i.t[t - 1];) t++;
					let n = {
						t: i.t.slice(e, t),
						p: i.p.slice(e, t),
						q: i.q.slice(e, t),
						s: i.s.slice(e, t)
					}, r = this.#U(n);
					for (let e of this.#e) e.send("trades", r);
				}
			}
		}
	}
	#U(e) {
		return this.cfd ? this.cfd.map(e) : e;
	}
	#W(e, t, n = this.boot) {
		this.#n = {
			state: e,
			msg: t,
			boot: n,
			rev: this.rev,
			venues: this.info(),
			...this.thin && this.#o ? { thin: this.base.files().map((e) => /\d{8}/.exec(e.name)[0]).filter((e) => this.#E(e)) } : {}
		};
		for (let e of this.#e) e.send("status", {
			...this.#n,
			source: "binance"
		});
	}
	info() {
		return [{
			id: "binance",
			label: "Binance",
			state: this.#r.state,
			holes: []
		}, ...this.venues.map((e) => ({
			id: e.id,
			label: e.label,
			state: e.state,
			holes: this.#o ? e.holes() : []
		}))];
	}
	#G() {
		if (!this.#o) {
			this.#W("connecting", this.#r.state === "live" ? "合併四家的成交…" : this.#r.msg || "連線中…", `${this.boot}-pre`);
			return;
		}
		if (this.#r.state !== "live") {
			this.#W("connecting", this.#r.msg);
			return;
		}
		let e = this.venues.filter((e) => e.state !== "live").map((e) => e.label), t = this.venues.map((e) => [e, e.holes()]).filter(([, e]) => e.length), n = t.filter(([e, t]) => e.id === "bybit" && t.every(([, e]) => e > Math.floor(this.now() / L) * L)), r = t.filter((e) => !n.includes(e)).map(([e]) => e.label), i = (e) => new Date(e + 288e5).toISOString().slice(11, 16), a = /休市/.test(this.#r.msg), o = (/・[^・]*補不到[^・]*/.exec(this.#r.msg)?.[0] ?? "") + (e.length ? `・${e.join("、")} 重連中，先看其他家` : "") + (r.length ? `・${r.join("、")} 前面有一段正在補` : "") + (n.length ? `・Bybit ${n[0][1].map(([e, t]) => `${i(e)}～${i(t)}`).slice(-2).join("、")} 那段要明天早上才補得到（量會少一點點）` : "");
		this.#W("live", (a ? "四家已接上・期貨休市中，這段時間的成交不收，開盤自動繼續" : "四家黃金即時（真實成交）") + o + (!a && this.cfd && this.cfd.age() > 72e5 && this.now() - E(T(this.now()) || "20260101") > 36e5 ? "・CFD 報價暫時抓不到，價位照上次的差距換算" : ""));
	}
	attach(e, { from: t, after: n } = {}) {
		clearTimeout(this.#p), this.start();
		let r = Number.isFinite(t) ? t : Number.isFinite(n) ? n + 1 : this.now() - L;
		if (this.#o) for (let t of this.base.files().map((e) => /\d{8}/.exec(e.name)[0])) {
			if (E(t) + L < r) continue;
			let n = this.#t.get(t);
			if (!n) {
				let e = this.#A(t);
				if (!e) continue;
				n = ic(e);
			}
			for (let t = tc(n.t, r), i; t < n.t.length; t = i) {
				for (i = Math.min(n.t.length, t + 2e4); i < n.t.length && n.t[i] === n.t[i - 1];) i++;
				e.send("trades", this.#U({
					t: n.t.slice(t, i),
					p: n.p.slice(t, i),
					q: n.q.slice(t, i),
					s: n.s.slice(t, i)
				}));
			}
		}
		return e.send("status", {
			...this.#n,
			state: this.#n.state === "idle" ? "connecting" : this.#n.state,
			source: "binance",
			boot: this.#n.boot ?? `${this.boot}-pre`,
			rev: this.rev,
			venues: this.info()
		}), this.#e.add(e), () => {
			this.#e.delete(e), !this.#e.size && !this.always && (this.#p = setTimeout(() => this.stop(), this.idleMs), this.#p.unref?.());
		};
	}
	get running() {
		return !!this.#a;
	}
	get watched() {
		return this.#e.size > 0;
	}
	start() {
		if (clearTimeout(this.#p), this.#a) return;
		let e = this.#a = Date.now() + Math.random();
		this.#_ = this.now(), this.base.always = !0, this.#i = this.base.attach({
			send: (e, t) => {
				if (e === "trades") this.cfd?.sec?.trades(t), (this.#o || this.#s) && rc(this.#c, t);
				else {
					let e = this.#r.state;
					this.#r = t, this.#o && e === t.state && this.#n.base === t.msg || this.#G(), this.#n.base = t.msg;
				}
			},
			end() {}
		}, { after: this.now() + L }), this.venues.forEach((t, n) => {
			setTimeout(() => {
				e === this.#a && t.start();
			}, 150 * (n + 1)).unref?.();
		});
		let t = setInterval(() => {
			e === this.#a && (this.#o ? (this.#H(), this.#g && this.now() >= this.#g && this.#z(e).catch(() => {})) : !this.#s && this.#r.state === "live" && (this.venues.every((e) => e.ready) || this.now() - this.#_ > this.settleMs) && (this.#G(), this.#I(e).catch(() => {})));
		}, this.tickMs), n = setInterval(() => {
			this.#M(), this.#o && this.#G();
		}, 3e5);
		n.unref?.(), this.#f = [t, n];
	}
	stop() {
		if (clearTimeout(this.#p), this.#a) {
			this.#a = 0;
			for (let e of this.#f) clearInterval(e);
			this.#M();
			for (let e of this.venues) e.stop();
			this.#i?.(), this.base.always = !1, this.base.stop(), this.#o = !1, this.#t.clear(), this.#c = R(), this.#l = [], this.#u = new uo(), this.#d = 0, this.#m.clear(), this.#x.clear(), this.#g = 0, this.#n = {
				state: "idle",
				msg: ""
			}, this.#r = {
				state: "idle",
				msg: ""
			};
			for (let e of this.#e) e.end?.();
			this.#e.clear();
		}
	}
}, z = 6e4, B = 36e5, oc = "https://fapi.binance.com/fapi/v1/klines?symbol=XAUUSDT&interval=1h&limit=1000", sc = "https://fapi.binance.com/fapi/v1/klines?symbol=XAUUSDT&interval=1m&limit=1", cc = "https://fapi.binance.com/fapi/v1/ticker/bookTicker?symbol=XAUUSDT", lc = "https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/XAU/USD", uc = (e) => {
	let t = [...e].sort((e, t) => e - t), n = t.length;
	return n ? n % 2 ? t[n >> 1] : (t[n / 2 - 1] + t[n / 2]) / 2 : NaN;
}, dc = (e) => Math.round(e * 10) / 10;
function el(e, t) {
	let n = {};
	for (let r of e) {
		let e = T(r[0]);
		if (!e || E(e) + 23 * B > t) continue;
		let [i, a, o, s] = r.slice(1, 5).map(Number);
		if (!(o > 0) || !(a >= o)) continue;
		let c = n[e];
		c ? (c[1] = Math.max(c[1], a), c[2] = Math.min(c[2], o), c[3] = s, c[4]++) : n[e] = [
			i,
			a,
			o,
			s,
			1
		];
	}
	let r = Object.keys(n).sort();
	return r.length && delete n[r[0]], Object.fromEntries(Object.entries(n).map(([e, t]) => [e, t.slice(0, 4)]));
}
function tl(e, t, n) {
	let r = n.filter((e) => e[0] >= t + 30 * z && e[0] <= t + 210 * z).map((e) => e[1] - e[2]), i = uc(r.length >= 6 ? r : n.filter((e) => e[0] < t).slice(-24).map((e) => e[1] - e[2]));
	return Number.isFinite(i) ? dc(e + i) : NaN;
}
var nl = class {
	constructor(e, { fetch: t = globalThis.fetch, now: n = Date.now, cfd: r = null, watched: i = () => !1, running: a = () => !0 } = {}) {
		this.running = a, this.watched = i, this.fastT = 0, this.slowBy = 0, this.cfd = r, this.dir = e, this.f = t, this.now = n, this.file = S(e, "days.json"), this.timer = 0, this.busy = !1, this.nextK = 0, this.nextS = 0, this.nextO = 0, this.d = {
			ohlc: {},
			opens: {},
			samples: []
		};
		try {
			let e = JSON.parse(h(this.file, "utf8"));
			for (let t of Object.keys(this.d)) e[t] && (this.d[t] = e[t]);
		} catch {}
		let o = this.cfd, s = this.d.samples;
		o && (s.length && (o.last = s[s.length - 1][0]), o.seed(s, Object.entries(this.d.opens).map(([e, t]) => [E(e), (t.p ?? NaN) - t.spot])));
	}
	get() {
		let e = {}, t = this.cfd;
		if (t) return {
			ohlc: Object.fromEntries(Object.entries(this.d.ohlc).map(([e, n]) => {
				let r = t.level(E(e) + 12 * B);
				return [e, n.map((e) => dc(e - r))];
			})),
			opens: Object.fromEntries(Object.entries(this.d.opens).map(([e, t]) => [e, dc(t.spot)])),
			est: Object.entries(this.d.opens).filter(([, e]) => e.src !== "user" && e.src !== "tradingview").map(([e]) => e)
		};
		for (let [t, n] of Object.entries(this.d.opens)) {
			let r = n.p ?? tl(n.spot, E(t), this.d.samples);
			Number.isFinite(r) && (e[t] = r);
		}
		return {
			ohlc: this.d.ohlc,
			opens: e
		};
	}
	start() {
		this.timer || (this.timer = setInterval(() => void this.tick(), 1e3), this.timer.unref?.(), this.tick(), this.cfd?.sec && this.#e(1e3));
	}
	stop() {
		clearInterval(this.timer), this.timer = 0, clearTimeout(this.fastT), this.fastT = 0;
	}
	#e(e) {
		clearTimeout(this.fastT), this.fastT = setTimeout(() => void this.fast().then((e) => {
			this.fastT && this.#e(e);
		}), e), this.fastT.unref?.();
	}
	async fast() {
		let e = this.now(), t = T(e);
		if (!t || !this.running()) return 5e3;
		try {
			let e = await this.#i(), n = this.now();
			e.ts >= E(t) && n - e.ts < 5e3 && this.cfd.quote(n, e.mid), this.slowBy = 0;
		} catch {
			return this.slowBy = Math.min(3e4, this.slowBy * 2 || 2e3), this.slowBy;
		}
		let n = this.watched() ? 1e3 : 5e3;
		return Math.max(200, n - (this.now() - e) % n);
	}
	#t(e) {
		return !T(E(e) - 90 * z);
	}
	async #n(e) {
		let t = E(e), n = [];
		if (this.cfd.min && !await this.cfd.min.ensure(T(t - B - z))) return NaN;
		for (let e = t - B - 5 * z; e < t - B; e += 5e3) n.push(this.cfd.off(e));
		try {
			let e = (await this.#r(`${sc}&startTime=${t}&endTime=${t + z - 1}`))[0];
			return Number(e?.[0]) === t ? Number(e[1]) - uc(n.filter(Number.isFinite)) : NaN;
		} catch {
			return NaN;
		}
	}
	setOpen(e, t) {
		if (!/^\d{8}$/.test(e) || !(E(e) <= this.now())) return "沒有這一天";
		let n = this.d.opens[e];
		if (t === 0) return n?.src === "user" && (n.auto ? this.d.opens[e] = n.auto : delete this.d.opens[e], this.nextO = 0, this.#a()), "";
		let r = Object.keys(this.d.opens).sort().at(-1), i = n?.spot ?? this.d.opens[r]?.spot;
		return !(t > 0) || i > 0 && Math.abs(t / i - 1) > .05 ? "價格差太多，看一下有沒有打錯" : (this.d.opens[e] = {
			spot: Math.round(t * 100) / 100,
			src: "user",
			at: this.now(),
			auto: n?.src === "user" ? n.auto : n
		}, this.#a(), "");
	}
	async #r(e) {
		let t = await this.f(e, {
			signal: AbortSignal.timeout(8e3),
			headers: { "User-Agent": "Mozilla/5.0" }
		});
		if (!t.ok) throw Error(`HTTP ${t.status}`);
		return t.json();
	}
	async #i() {
		let e = (await this.#r(lc))[0], t = e?.spreadProfilePrices?.[0], n = (Number(t?.bid) + Number(t?.ask)) / 2;
		if (!(n > 0) || !(e.ts > 0)) throw Error("報價格式不對");
		return {
			mid: n,
			ts: Number(e.ts)
		};
	}
	#a() {
		try {
			this.dir;
			let e = this.file + ".tmp";
			g(e, JSON.stringify(this.d)), v(e, this.file);
		} catch {}
	}
	async tick() {
		if (!this.busy) {
			this.busy = !0;
			try {
				let e = this.now(), t = T(e), n = t ? E(t) : 0;
				if (t && this.cfd && !this.d.opens[t] && e >= n + 2e3 && e >= this.nextO && !this.#t(t)) {
					this.nextO = e + 2e4;
					let r = await this.#n(t);
					if (r > 0 && !this.d.opens[t]) {
						this.d.opens[t] = {
							spot: Math.round(r * 100) / 100,
							src: "perp",
							at: n
						}, this.#a();
						return;
					}
				}
				if (t && !this.d.opens[t] && e - n < (this.cfd ? 15 : 5) * z && (!this.cfd || this.#t(t))) {
					try {
						let e = await this.#i();
						e.ts >= n && !this.d.opens[t] && (this.d.opens[t] = {
							spot: Math.round(e.mid * 1e3) / 1e3,
							src: "swissquote",
							at: e.ts
						}, this.#a());
					} catch {}
					return;
				}
				if (t && e - n >= 30 * z && e >= this.nextS) {
					this.nextS = e + 5 * z;
					try {
						let [t, n] = await Promise.all([this.#i(), this.#r(cc)]), r = (Number(n.bidPrice) + Number(n.askPrice)) / 2;
						if (r > 0 && e - t.ts < z) {
							this.d.samples.push([
								e,
								Math.round(r * 1e3) / 1e3,
								Math.round(t.mid * 1e3) / 1e3
							]), this.cfd?.note(e, r, t.mid), this.d.samples = this.d.samples.filter((t) => e - t[0] < 96 * B);
							for (let [t, n] of Object.entries(this.d.opens)) if (n.p === void 0 && e - E(t) > 215 * z) {
								let e = tl(n.spot, E(t), this.d.samples);
								Number.isFinite(e) && (n.p = e);
							}
							let n = Object.keys(this.d.opens).sort();
							for (let e of n.slice(0, -60)) delete this.d.opens[e];
							this.#a();
						}
					} catch {}
					return;
				}
				if (e >= this.nextK) {
					this.nextK = e + 5 * z;
					try {
						let t = el(await this.#r(oc), e);
						Object.keys(t).sort().length >= 20 && (this.d.ohlc = t, this.nextK = e + B, this.#a());
					} catch {}
				}
			} finally {
				this.busy = !1;
			}
		}
	}
}, rl = 86400, il = -32768, al = 864e5, ol = (e, t, n) => Math.max(Math.min(e, t), Math.min(Math.max(e, t), n)), sl = (e, t, n, r) => e - n > 2e3 ? t : n - e > 2e3 ? r : (r + t) / 2, cl = () => new Int16Array(rl).fill(il), ll = (e) => {
	try {
		let t = h(e);
		if (t.length !== 172800) return null;
		let n = new Int16Array(rl);
		for (let e = 0; e < rl; e++) n[e] = t[e * 2] | t[e * 2 + 1] << 8;
		return n;
	} catch {
		return null;
	}
}, ul = (e) => Buffer.from(e.buffer, e.byteOffset, e.byteLength), dl = class {
	constructor(e, { keep: t = 9, now: n = () => Date.now() } = {}) {
		this.now = n, this.lag = 2e3, this.lagT = 0, this.dead = !1, this.dir = S(e, "gap"), this.keep = t, this.days = /* @__PURE__ */ new Map(), this.cur = null, this.a = this.b = 0, this.hi = 0, this.b1 = this.a1 = null, this.g = [
			NaN,
			NaN,
			-1e9
		], this.fd = 0, this.fday = "";
	}
	file(e, t = !1) {
		return S(this.dir, `${t ? "fill" : "gap"}_${e}.bin`);
	}
	#e(e) {
		let t = this.days.get(e);
		return t || (t = {
			live: ll(this.file(e)),
			fill: ll(this.file(e, !0))
		}, this.days.set(e, t), this.days.size > 12 && this.days.delete(this.days.keys().next().value), t);
	}
	at(e) {
		if (!(e >= this.a && e < this.b)) {
			let t = T(e);
			if (!t) return NaN;
			this.a = E(t), this.b = this.a + al, this.cur = this.#e(t);
		}
		let { live: t, fill: n } = this.cur, r = Math.floor((e - this.a) / 1e3);
		if (t) {
			for (let e = r, n = Math.max(0, r - 60); e >= n; e--) if (t[e] !== -32768) return t[e] / 100;
		}
		if (n) {
			for (let e = r, t = Math.max(0, r - 60); e >= t; e--) if (n[e] !== -32768) return n[e] / 100;
		}
		return NaN;
	}
	last(e, t) {
		if (!(e >= this.a && e < this.b)) return null;
		let { live: n } = this.cur, r = Math.floor((e - this.a) / 1e3);
		if (!n) return null;
		if (this.li !== r || this.lx !== n) {
			this.li = r, this.lx = n, this.lv = null;
			for (let e = r, i = Math.max(0, r - t); e >= i; e--) if (n[e] !== -32768) {
				this.lv = [n[e] / 100, r - e];
				break;
			}
		}
		return this.lv;
	}
	trades(e) {
		let t = this.now(), n = t - e.t[e.t.length - 1];
		e.t.length && (this.lag = Math.max(-15e3, Math.min(this.lag + Math.max(0, t - this.lagT) * .01, n, 15e3)), this.lagT = t);
		for (let t = e.t.length - 1, n = !1, r = !1; t >= 0 && !(r && n); t--) e.s[t] > 0 ? n || (n = !0, this.b1 = [e.t[t], e.p[t]]) : r || (r = !0, this.a1 = [e.t[t], e.p[t]]);
	}
	quote(e, t, n = NaN) {
		let { a1: r, b1: i } = this;
		if (this.dead || !r || !i || e - Math.max(r[0], i[0]) - this.lag > 3e3 || !(t > 0)) return !1;
		let a = sl(...i, ...r) - t;
		if (Math.abs(a) > 60) return !1;
		let o = this.g, s = e - o[2];
		s > 15e3 && (o[0] = o[1] = a, this.ease = n === n);
		let c = ol(a, o[0], o[1]);
		if (o[1] = o[0], o[0] = a, o[2] = e, this.ease) {
			let e = .05 * (s > 15e3 ? 1 : Math.max(1, Math.round(s / 1e3)));
			Math.abs(c - n) <= e ? this.ease = !1 : c = n + (c > n ? e : -e);
		}
		let l = Math.round(c * 100), u = (Math.floor(Math.max(e, this.hi) / 1e3) + 1) * 1e3, d = T(u);
		if (!d) return !1;
		let f = this.#e(d), p = Math.floor((u - E(d)) / 1e3);
		return f.live ??= cl(), f.live[p] === -32768 && (f.live[p] = l, this.#t(d, f.live, p), !0);
	}
	#t(e, t, n) {
		try {
			if (this.fday !== e) {
				this.close(), this.dir;
				let n = this.file(e), r = !1;
				try {
					r = _(n).size === rl * 2;
				} catch {}
				r || (g(`${n}.tmp`, ul(t)), v(`${n}.tmp`, n), this.#n(e)), this.fd = ne(n, "r+"), this.fday = e;
			}
			re(this.fd, ul(t), n * 2, 2, n * 2);
		} catch {
			this.close();
		}
	}
	#n(e) {
		try {
			let t = b(this.dir).filter((e) => /^(gap|fill)_\d{8}\.bin$/.test(e)), n = [...new Set(t.map((e) => e.slice(-12, -4)))].filter((t) => t < e).sort().slice(0, -this.keep);
			for (let e of t) n.includes(e.slice(-12, -4)) && y(S(this.dir, e));
		} catch {}
	}
	reload(e) {
		this.days.delete(e), this.a = this.b = 0;
	}
	stop() {
		this.dead = !0, this.close();
	}
	close() {
		if (this.fd) try {
			ie(this.fd);
		} catch {}
		this.fd = 0, this.fday = "";
	}
}, eu = 6e4, tu = (e) => Math.round(e * 10) / 10, nu = (e) => {
	let t = [...e].sort((e, t) => e - t), n = t.length;
	return n % 2 ? t[n >> 1] : (t[n / 2 - 1] + t[n / 2]) / 2;
}, ru = 5.9, iu = 7, au = .1, ou = class {
	constructor(e, { now: t = () => Date.now(), sec: n = !1, min: r = null } = {}) {
		this.min = r, r && (r.onLate = () => {
			this.rev++, this.onFirst();
		}), this.sec = n ? new dl(e, { now: t }) : null, this.rev = 0, this.file = S(e, "cfd.json"), this.dir = e, this.now = t, this.d = {
			v: 1,
			at: 0,
			base: 0,
			cps: []
		}, this.w = [], this.last = 0, this.hint = 0, this.onFirst = () => {};
		try {
			let e = JSON.parse(h(this.file, "utf8"));
			Array.isArray(e.cps) && e.cps.every((e) => e?.length === 2 && e.every(Number.isFinite)) && (this.d = {
				...this.d,
				...e
			});
		} catch {}
	}
	get known() {
		return this.d.cps.length > 0;
	}
	seed(e, t = []) {
		if (this.known || !e.length) return;
		let n = t.filter((t) => t[0] < e[0][0] && Number.isFinite(t[1])).sort((e, t) => e[0] - t[0]).map(([e, t]) => [e, tu(t)]);
		this.d.cps = n;
		for (let t of e) this.#e(t[0], t[1] - t[2]);
		this.d.cps[0][0] = 0, this.d.at = this.now(), this.d.base = tu(this.d.cps[this.d.cps.length - 1][1]), this.last = e[e.length - 1][0], this.#n();
	}
	note(e, t, n) {
		let r = t - n;
		if (!Number.isFinite(r) || Math.abs(r) > 60) return;
		!this.w.length && this.known && (this.w = [
			,
			,
			,
			,
			,
			,
		].fill(this.d.cps[this.d.cps.length - 1][1]));
		let i = !this.known, a = this.d.cps.length;
		this.last = e, i && this.w.length < 2 ? this.w.push(r) : (this.#e(e, r), i && (this.d.cps[0][0] = 0, this.d.at = this.now(), this.d.base = this.d.cps[0][1]), this.d.cps.length !== a && this.#n(), i && this.onFirst());
	}
	#e(e, t) {
		this.w.push(t), this.w.length > iu && this.w.shift();
		let n = this.d.cps, r = nu(this.w), i = n.length ? n[n.length - 1][1] : NaN;
		n.length ? Math.abs(r - i) < .08 || n.push([Math.max(e + eu, n[n.length - 1][0] + 1), tu(i + (r > i ? au : -.1))]) : n.push([e + eu, tu(r)]);
	}
	off(e) {
		if (!this.sec) return this.#t(e);
		let t = this.sec.at(e);
		if (t === t) return t;
		let n = this.sec.last(e, 360), r = this.#t(e);
		return n ? r + (n[0] - r) * Math.min(1, 1 - (n[1] - 60) / 300) : r;
	}
	#t(e) {
		let t = this.min ? this.min.at(e) : NaN;
		return t === t ? t : this.slow(e);
	}
	level(e) {
		let t = this.min ? this.min.peek(e) : NaN;
		return t === t ? t : this.slow(e);
	}
	cur() {
		let e = this.min ? this.min.latest() : NaN;
		return e === e ? e : null;
	}
	quote(e, t) {
		return this.sec.quote(e, t, this.off(e));
	}
	slow(e) {
		let t = this.d.cps;
		if (!t.length) return ru;
		let n = this.hint;
		if (n >= t.length || t[n][0] > e || n + 1 < t.length && t[n + 1][0] <= e) {
			let r = 0, i = t.length;
			for (; r < i;) {
				let n = r + i >> 1;
				t[n][0] <= e ? r = n + 1 : i = n;
			}
			n = this.hint = Math.max(0, r - 1);
		}
		return t[n][1];
	}
	price(e, t) {
		return Math.round((t - this.off(e)) * 10) / 10;
	}
	map(e) {
		let t = e.t.length, n = Array(t);
		this.sec && t && e.t[t - 1] > this.sec.hi && (this.sec.hi = e.t[t - 1]);
		for (let t = 0; t < n.length; t++) n[t] = this.price(e.t[t], e.p[t]);
		return {
			...e,
			p: n
		};
	}
	refill(e) {
		if (this.sec && e.length) {
			for (let t of e) this.sec.reload(t);
			this.rev++, this.onFirst();
		}
	}
	stop() {
		this.sec?.stop(), this.min?.stop();
	}
	page() {
		return this.known ? {
			d: this.d.base,
			at: this.d.at
		} : {
			d: ru,
			at: this.now()
		};
	}
	age() {
		return this.last ? this.now() - this.last : 1e400;
	}
	#n() {
		try {
			this.dir;
			let e = `${this.file}.tmp`;
			g(e, JSON.stringify(this.d)), v(e, this.file);
		} catch {}
	}
}, V = 6e4, H = 60 * V, su = 24 * H, cu = 1500, lu = (e) => new Promise((t) => setTimeout(t, e)), uu = "https://www.okx.com/api/v5/market/", du = "https://fapi.binance.com/fapi/v1/klines?interval=1m", ed = {
	inst: "XAU-USD",
	sym: "XAUUSDT",
	back: 5,
	step: .3,
	bias: .1,
	unit: 1e3,
	lead: 0,
	ratio: !1,
	max: 60
}, td = (e) => {
	let t = e.filter(Number.isFinite).sort((e, t) => e - t), n = t.length;
	return n ? t[n - 1 >> 1] : NaN;
}, nd = (e) => (Number(e[1]) + Number(e[2]) + Number(e[3]) + Number(e[4])) / 4;
function rd(e, t, n, r = NaN, { back: i, step: a, bias: o, unit: s, lead: c } = ed) {
	let l = r;
	for (let r = 0; r <= n; r++) {
		if (t[r] === t[r]) {
			l = t[r];
			continue;
		}
		let n = r + c ? td(e.slice(Math.max(0, c + r - 2 - i + 1), Math.max(0, c + r - 2 + 1))) : NaN;
		n === n || r && l === l || (n = td(e.slice(c, c + 3))) !== n || (l = NaN), n !== n && (n = l - o), n === n && (n += o, t[r] = l = Math.round((l === l ? l + Math.max(-a, Math.min(a, n - l)) : n) * s) / s);
	}
	return t;
}
var id = class {
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Map();
	#n = Promise.resolve();
	#r = 0;
	#i = /* @__PURE__ */ new Set();
	#a = 0;
	#o = 0;
	#s = !1;
	#c = 0;
	#l = 0;
	#u = 0;
	#d = null;
	onLate = () => {};
	constructor(e, { fetcher: t = (...e) => fetch(...e), now: n = () => Date.now(), gate: r = null, keep: i = 5, gapMs: a = 230, src: o = ed } = {}) {
		Object.assign(this, {
			dir: S(e, "min"),
			fetcher: t,
			now: n,
			gate: r,
			keep: i,
			gapMs: a,
			src: o
		});
	}
	#f(e) {
		return S(this.dir, `min_${e}.json`);
	}
	#p(e) {
		let t = this.#e.get(e);
		if (t) return t;
		t = {
			day: e,
			o: E(e),
			raw: Array(cu + this.src.lead).fill(NaN),
			v: Array(cu).fill(NaN),
			tip: -1,
			top: -1 - this.src.lead,
			ok: !1,
			done: !1,
			asked: !1
		};
		try {
			let n = JSON.parse(h(this.#f(e), "utf8"));
			n.k === 1 && n.v.length && n.v.length <= cu && n.v.every((e) => e === null || Number.isFinite(e)) && (n.v.forEach((e, n) => {
				t.v[n] = e === null ? NaN : e / this.src.unit;
			}), t.tip = n.v.length - 1, t.done = t.ok = !!n.done);
		} catch {}
		return this.#e.set(e, t), t;
	}
	at(e) {
		if (!(e >= this.#l && e < this.#u)) {
			let t = T(e);
			if (!t) return NaN;
			this.#d = this.#p(t), this.#l = this.#d.o, this.#u = this.#l + su;
		}
		let t = this.#d, n = Math.floor((e - t.o) / V), { v: r } = t;
		if (!t.ok && t.tip < 0 && n < 5 && Math.abs(this.now() - e) < 5 * V) {
			let e = this.#v(t);
			e === e && (r[0] = e, t.tip = 0, t.ok = !0, this.#i.add(t.day), this.#c = 0);
		}
		if (!t.ok) return t.asked = !0, NaN;
		if (n > t.tip) {
			if (t.tip < 0 || r[t.tip] !== r[t.tip]) return NaN;
			for (let e = t.tip + 1; e <= n && e < cu; e++) r[e] = r[t.tip];
			t.tip = Math.min(n, 1499), this.#i.add(t.day);
		}
		let i = r[n], a = n ? r[n - 1] : NaN;
		return a === a ? a + (i - a) * ((e - t.o) / V - n) : i;
	}
	peek(e) {
		let t = T(e);
		if (!t) return NaN;
		let n = this.#p(t), r = Math.floor((e - n.o) / V);
		return n.ok && r <= n.tip ? n.v[r] : NaN;
	}
	near(e) {
		let t = T(e);
		if (!t) return NaN;
		let n = this.#p(t), r = Math.min(n.tip, Math.floor((e - n.o) / V));
		if (r < 0) return NaN;
		let i = n.v[r], a = r ? n.v[r - 1] : NaN, o = Math.min(1, (e - n.o) / V - r);
		return a === a ? a + (i - a) * o : i;
	}
	has(e) {
		let t = T(e);
		return !!t && this.#p(t).ok;
	}
	latest() {
		let e = this.now(), t = this.has(e) ? this.at(e) : NaN;
		if (t === t) return t;
		for (let e of [...this.#e.values()].filter((e) => e.ok && e.tip >= 0).sort((e, t) => t.o - e.o)) return e.v[e.tip];
		return NaN;
	}
	#m(e) {
		let t = this.#n.then(() => this.#h(`${uu}${e}`));
		return this.#n = this.#n.then(() => lu(e.startsWith("h") ? this.gapMs : this.gapMs / 2)), t.then((e) => {
			if (e?.code !== "0" || !Array.isArray(e.data)) throw Error("OKX 回應不對");
			return e.data;
		});
	}
	async #h(e) {
		let t = await this.fetcher(e, { signal: AbortSignal.timeout(8e3) });
		if (!t.ok) throw Error(`HTTP ${t.status}`);
		return t.json();
	}
	async #g(e, t) {
		let n = Math.round((t - e) / V), r = `${du}&symbol=${this.src.sym}&startTime=${e}&endTime=${t - 1}&limit=${Math.min(1500, n)}`, i = this.gate, a;
		if (!i) return this.#h(r);
		await i.take(!1, () => !0, 1), i.sent();
		try {
			a = await this.fetcher(r, { signal: AbortSignal.timeout(8e3) });
		} finally {
			i.back(Number(a?.headers.get("x-mbx-used-weight-1m")) || 0);
		}
		if ((a.status === 429 || a.status === 418) && i.block(Math.min(7200, Number(a.headers.get("retry-after")) || 60) * 1e3), !a.ok) throw Error(`HTTP ${a.status}`);
		return a.json();
	}
	async #_(e, t, n) {
		if (!(n > t)) return;
		let r = [];
		for (let e = n; e > t; e -= 100 * V) {
			let n = Math.min(100, Math.round((e - t) / V)), i = e - n * V > this.now() - 1400 * V;
			r.push(this.#m(`${i ? "index-candles" : "history-index-candles"}?instId=${this.src.inst}&bar=1m&limit=${n}&after=${e}`));
		}
		let [i, ...a] = await Promise.all([this.#g(t, n), ...r]);
		if (!Array.isArray(i)) throw Error("Binance 回應不對");
		let o = new Map(i.filter((e) => e[6] < this.now() + 500).map((e) => [Number(e[0]), nd(e)]));
		for (let r of a.flat()) {
			let i = Number(r[0]), a = this.src.ratio ? nd(r) / o.get(i) : o.get(i) - nd(r), s = Math.round((i - e.o) / V) + this.src.lead;
			r[5] === "1" && i >= t && i < n && Math.abs(a) < this.src.max && (e.raw[s] = a);
		}
	}
	#v(e) {
		for (let t = e.o - H - V; t > e.o - 6 * su; t -= H) {
			let e = T(t);
			if (!e) continue;
			let n = this.#p(e);
			return n.ok && n.tip >= 0 ? n.v[n.tip] : NaN;
		}
		return NaN;
	}
	#y(e) {
		let t = this.src.lead;
		e.top = e.raw.findLastIndex((e) => e === e) - t;
		let n = this.now() >= e.o + su, r = n ? 1439 : e.top + 2;
		return e.top < -t && e.tip < 0 ? !1 : (r > e.tip && (rd(e.raw, e.v, r, this.#v(e), this.src), e.tip = r, this.#i.add(e.day)), n && (e.done = !0), e.tip >= 0 && e.v[e.tip] === e.v[e.tip]);
	}
	ensure(e) {
		let t = this.#p(e);
		if (t.ok) return Promise.resolve(!0);
		let n = this.#t.get(e);
		return n || (n = (async () => {
			let { lead: n, back: r } = this.src, i = t.o + Math.max(-n, t.tip - 2 - r) * V, a = Math.min(t.o + 23 * H, Math.floor(this.now() / V) * V);
			return await this.#_(t, i, a), this.#y(t) ? (t.ok = !0, this.#w(), t.asked && this.onLate(e), !0) : !1;
		})().catch(() => !1).finally(() => this.#t.delete(e)), this.#t.set(e, n), n);
	}
	want(e = this.keep) {
		let t = [];
		for (let n = this.now(); t.length < e; n -= H) {
			let e = T(n);
			e && !t.includes(e) && t.push(e);
		}
		return t;
	}
	start() {
		if (this.#r) return;
		let e = this.#r = Date.now() + Math.random();
		this.#b(e);
	}
	async #b(e) {
		for (this.#x(e); e === this.#r;) {
			try {
				await this.#S();
			} catch {}
			await lu(1e3);
		}
	}
	async #x(e) {
		for (let t = 0; e === this.#r;) {
			let e = this.want().find((e) => !this.#p(e).ok);
			e && (t = await this.ensure(e) ? 0 : t + 1), await lu(e ? t ? Math.min(6e4, 3e3 * 2 ** (t - 1)) : 50 : 3e4);
		}
	}
	async #S() {
		let e = this.now();
		if (!(this.#s || e < this.#c)) {
			this.#s = !0;
			try {
				await this.#C(e);
			} finally {
				this.#s = !1;
			}
		}
	}
	async #C(e) {
		let { lead: t, back: n } = this.src, r = T(e) || (t ? T(e + V) : ""), i = Math.floor(e / V) * V - V;
		if (this.#c = Math.floor(e / V) * V + V + 8e3, !r) return this.#w();
		let a = this.#p(r);
		if (!a.ok) {
			this.#c = 0, t && a.o > e - 5 * V && (this.#c = e + 5e3, this.ensure(r));
			return;
		}
		let o = a.o + Math.max(-t, a.top >= -t ? a.top + 1 : a.tip - 2 - n) * V;
		if (!(i < a.o - t * V)) {
			try {
				await this.#_(a, Math.max(o, i - 1400 * V), i + V), this.#y(a), a.o + a.top * V < i ? this.#c = Math.min(this.#c, this.now() + 6e3 * ++this.#o) : this.#o = 0, this.#a = 0;
			} catch {
				this.#c = this.now() + Math.min(3e4, 4e3 * 2 ** Math.min(3, this.#a++));
			}
			this.#w();
		}
	}
	#w() {
		for (let e of [...this.#i]) {
			let t = this.#e.get(e);
			if (this.#i.delete(e), t) try {
				this.dir;
				let n = this.#f(e);
				g(`${n}.tmp`, JSON.stringify({
					k: 1,
					done: t.done,
					v: t.v.slice(0, t.tip + 1).map((e) => e === e ? Math.round(e * this.src.unit) : null)
				})), v(`${n}.tmp`, n);
			} catch {
				this.#i.add(e);
				return;
			}
		}
		let e = this.want(9).at(-1);
		for (let t of this.#e.keys()) t < e && this.#e.delete(t);
		try {
			for (let t of b(this.dir)) {
				let n = /^min_(\d{8})\.json/.exec(t);
				n && n[1] < e && y(S(this.dir, t));
			}
		} catch {}
	}
	save() {
		this.#w();
	}
	poke() {
		this.#S();
	}
	stop() {
		this.#r = 0, this.#w();
	}
}, ad = 6e4, U = 60 * ad, od = 24 * U, sd = 15 * ad, cd = (e) => /\d{8}/.exec(e)[0], ld = (e, t) => {
	let n = 0, r = e.length;
	for (; n < r;) {
		let i = n + r >> 1;
		e[i] < t ? n = i + 1 : r = i;
	}
	return n;
}, ud = (e) => ({
	inst: e.idx.inst,
	sym: e.sym,
	back: 15,
	step: 1e400,
	bias: 0,
	unit: 1e5,
	lead: 20,
	ratio: !0,
	max: 1e4
}), W = /* @__PURE__ */ new Map();
function dd(e) {
	let t = W.get(e);
	if (t) return t;
	let n = M(e);
	t = [];
	for (let e = n; e < n + od; e += sd) {
		let n = T(e), r = t.at(-1);
		n && (r && r[0] === n && r[2] === e ? r[2] = e + sd : t.push([
			n,
			e,
			e + sd
		]));
	}
	return W.set(e, t), W.size > 40 && W.delete(W.keys().next().value), t;
}
var ef = class {
	#e = /* @__PURE__ */ new Set();
	#t = 0;
	#n = 0;
	#r = /* @__PURE__ */ new Set();
	#i = /* @__PURE__ */ new Set();
	#a = 0;
	#o = 0;
	constructor(e, t, { min: n, waitMs: r = 1e4, oldMs: i = 6e4, now: a = Date.now, ...o } = {}) {
		this.m = P[t], this.now = a, this.waitMs = r, this.oldMs = i, this.c = new sa(e, t, {
			...o,
			now: a
		}), this.min = n ?? new id(e, {
			gate: o.gate ?? oa,
			...o.fetcher ? { fetcher: o.fetcher } : {},
			now: a,
			keep: 7,
			gapMs: 400,
			src: ud(this.m)
		});
	}
	get running() {
		return this.c.running;
	}
	get watched() {
		return this.c.watched;
	}
	k(e) {
		let t = this.min.at(e);
		if (t === t) return t;
		for (let t of [this.min.near(e), this.min.latest()]) if (t === t) return t;
		return this.m.idx.k;
	}
	price(e, t) {
		return T(e) ? Math.round(t * this.k(e) * 10) / 10 : NaN;
	}
	#s(e) {
		return this.min.has(E(e));
	}
	#c() {
		let e = this.c.files(), t = /* @__PURE__ */ new Map();
		for (let n of e) for (let [e, r, i] of dd(cd(n.name))) this.c.any(cd(n.name), r, i) && (t.get(e) ?? t.set(e, /* @__PURE__ */ new Set()).get(e)).add(n);
		let n = [...t.keys()].sort();
		return n.length > 1 && E(n[0]) < M(cd(e[0].name)) && t.delete(n.shift()), n.map((e) => [e, t.get(e)]);
	}
	files() {
		let e = this.#c(), t = this.now() - (this.#o || this.now()), n = [];
		for (let r = e.length - 1; r >= 0; r--) {
			let [i, a] = e[r], o = this.#s(i);
			if (o || this.#r.add(i), !o && t < (n.length ? this.oldMs : this.waitMs)) {
				for (let [t] of e.slice(0, r)) this.#r.add(t);
				break;
			}
			o || this.#i.add(i);
			let s = [...a], c = s.at(-1), l = `${this.m.file}_trades_${i}.json`;
			n.unshift({
				name: l,
				url: `/api/ref/${l}?v=${s.map((e) => e.url.split("v=")[1]).join("-")}.${this.#t}`,
				bytes: s.reduce((e, t) => e + t.bytes, 0),
				boot: c.boot,
				rev: c.rev + this.#t
			});
		}
		return n;
	}
	body(e) {
		let t = E(e), n = [], r = [], i = [], a = [], o = 0;
		for (let s of /* @__PURE__ */ new Set([j(t), j(t + od - U)])) for (let t of this.c.rows(s)) for (let [c, l, u] of dd(s)) if (c === e) for (let e = ld(t.t, l), s = ld(t.t, u); e < s; e++) n.push(t.t[e] - o), o = t.t[e], r.push(Math.round(t.p[e] * this.k(o) * 10)), i.push(t.q[e]), a.push(t.s[e]);
		return n.length ? Buffer.from(JSON.stringify({
			source: `Binance ${this.m.sym} aggTrades × ${this.m.idx.inst}`,
			unit: this.m.unit,
			priceScale: 10,
			events: 1,
			t: n,
			p: r,
			q: i,
			s: a
		})) : null;
	}
	saved() {
		return this.c.saved();
	}
	save() {
		try {
			this.c.saved(), this.min.save();
		} catch {}
	}
	#l(e) {
		let t = {
			t: [],
			p: [],
			q: [],
			s: []
		};
		for (let n = 0; n < e.t.length; n++) {
			let r = this.price(e.t[n], e.p[n]);
			r === r && (t.t.push(e.t[n]), t.p.push(r), t.q.push(e.q[n]), t.s.push(e.s[n]));
		}
		return t;
	}
	#u(e) {
		let t = e.state === "live" && !T(this.now()), n = [...this.#i].some((e) => !this.#s(e));
		return {
			...e,
			rev: (e.rev ?? 0) + this.#t,
			msg: `${e.msg}${t ? "・期貨休市中，開盤自動繼續" : ""}${n ? "・指數暫時查不到，價位是大概的" : ""}`
		};
	}
	#d(e) {
		let t = e.t.findIndex((e) => T(e));
		if (t < 0) return !0;
		let n = e.t.findLastIndex((e) => T(e));
		return this.min.has(e.t[t]) && this.min.has(e.t[n]);
	}
	#f() {
		if (!this.c.running) return this.#p();
		let e = [...this.#r].filter((e) => this.#s(e));
		if (e.length && (e.length === this.#r.size || this.now() - this.#n > 2e4)) {
			this.#t++, this.#n = this.now();
			for (let t of e) this.#r.delete(t), this.#i.delete(t);
		}
		for (let e of this.#e) e.go(), e.say();
	}
	#p() {
		clearInterval(this.#a), this.#a = 0, this.#o = 0, this.min.stop();
	}
	start() {
		this.#a || (this.#o = this.#n = this.now(), this.min.start(), this.#a = setInterval(() => this.#f(), 250), this.#a.unref?.()), this.c.start();
	}
	attach(e, t) {
		this.start();
		let n = null, r = "", i = [], a = {
			go: () => {
				for (; i.length && (this.#d(i[0]) || this.now() - this.#o > this.waitMs);) {
					let t = this.#l(i.shift());
					t.t.length && e.send("trades", t);
				}
			},
			say: () => {
				if (!n) return;
				let t = this.#u(n), i = JSON.stringify([
					t.state,
					t.msg,
					t.boot,
					t.rev
				]);
				i !== r && (r = i, e.send("status", t));
			}
		};
		this.#e.add(a);
		let o = this.c.attach({
			end: () => e.end?.(),
			send: (e, t) => {
				if (e === "status") return n = t, a.say();
				i.push(t), a.go();
			}
		}, t);
		return () => {
			this.#e.delete(a), o();
		};
	}
	stop() {
		this.c.stop(), this.#p(), this.#r.clear(), this.#i.clear(), this.#e.clear();
	}
}, tf = class {
	#e = {};
	#t = null;
	#n = 0;
	constructor(e, t, { fetcher: n = (...e) => fetch(...e), now: r = Date.now } = {}) {
		Object.assign(this, {
			m: P[t],
			dir: e,
			file: S(e, "days.json"),
			fetcher: n,
			now: r
		});
		try {
			this.#e = JSON.parse(h(this.file, "utf8")).ohlc ?? {};
		} catch {}
	}
	#r() {
		let e = this.now(), t = T(e);
		for (let n = e;; n -= U) {
			let e = T(n);
			if (e && e !== t) return e;
		}
	}
	async get() {
		return !this.#e[this.#r()] && this.now() >= this.#n && await (this.#t ??= this.#a().catch(() => {
			this.#n = this.now() + 3e4;
		}).finally(() => {
			this.#t = null;
		})), {
			ohlc: this.#e,
			opens: {}
		};
	}
	async #i(e) {
		let t = await this.fetcher(e, { signal: AbortSignal.timeout(8e3) });
		if (!t.ok) throw Error(`HTTP ${t.status}`);
		return t.json();
	}
	async #a() {
		let e = this.now(), t = 4 * U, n = /* @__PURE__ */ new Map(), r = await this.#i(`https://fapi.binance.com/fapi/v1/klines?symbol=${this.m.sym}&interval=1h&limit=1499`), i = /* @__PURE__ */ new Map(), a = (e) => (Number(e[1]) + Number(e[2]) + Number(e[3]) + Number(e[4])) / 4, o = Number(r[0]?.[0]);
		for (let e of r) {
			let n = Math.floor(e[0] / t) * t, r = i.get(n);
			r ? (r[0]++, r[2] = Math.max(r[2], e[2]), r[3] = Math.min(r[3], e[3]), r[4] = e[4]) : i.set(n, [
				1,
				e[1],
				Number(e[2]),
				Number(e[3]),
				e[4]
			]);
		}
		for (let r = Math.floor(e / t) * t, s = 0; r > o && s < 6; r -= 100 * t, s++) {
			let e = await this.#i(`https://www.okx.com/api/v5/market/history-index-candles?instId=${this.m.idx.inst}&bar=4H&limit=100&after=${r}`);
			if (e?.code !== "0" || !Array.isArray(e.data)) throw Error("OKX 回應不對");
			for (let r of e.data) {
				let e = Number(r[0]), o = i.get(e), s = o?.[0] === 4 ? a(r) / a(o) : NaN;
				r[5] === "1" && s > 0 && s < 1e4 && T(e) && T(e) === T(e + t - 1) && n.set(e + t / 2, s);
			}
			if (e.data.length < 100) break;
		}
		let s = [...n.keys()].sort((e, t) => e - t);
		if (!s.length) throw Error("沒有指數");
		let c = (e) => {
			let r = ld(s, e);
			if (r <= 0) return n.get(s[0]);
			if (r >= s.length) return n.get(s.at(-1));
			let i = s[r - 1], a = s[r];
			return a - i > 2 * t ? n.get(a - e < 12 * U ? a : i) : n.get(i) + (n.get(a) - n.get(i)) * (e - i) / (a - i);
		}, l = {}, u = T(e), d = (e) => Math.round(e * 10) / 10;
		for (let n of r) {
			let r = Number(n[0]), i = T(r);
			if (!i || i === u || !(r < e) || r + t < s[0]) continue;
			let [a, o, f, p] = n.slice(1, 5).map(Number);
			if (!(f > 0)) continue;
			let m = d(a * c(r)), h = d(p * c(r + U)), g = c(r + U / 2), _ = Math.max(m, h, d(o * g)), v = Math.min(m, h, d(f * g)), y = l[i];
			y ? (y[1] = Math.max(y[1], _), y[2] = Math.min(y[2], v), y[3] = h) : l[i] = [
				m,
				_,
				v,
				h
			];
		}
		let f = Object.keys(l).sort();
		if (f.length && E(f[0]) < o && delete l[f[0]], !Object.keys(l).length) throw Error("沒有資料");
		this.#e = l;
		try {
			this.dir, g(`${this.file}.tmp`, JSON.stringify({ ohlc: l })), v(`${this.file}.tmp`, this.file);
		} catch {}
	}
}, nf = "https://fapi.binance.com/fapi/v1/ticker/24hr", rf = new Map([["XAUUSDT", "xau"], ...dr.map((e) => [e.sym, e.id])]), af = dr.filter((e) => e.idx), of = 6e4, sf = 6e5, cf = 1e4, lf = 6e3, uf = class {
	#e = null;
	#t = {};
	#n = -1e15;
	#r = -1e15;
	#i = null;
	constructor({ gate: e, fetcher: t = fetch, now: n = Date.now }) {
		Object.assign(this, {
			gate: e,
			fetcher: t,
			now: n
		});
	}
	async get(e = null) {
		let t = this.now();
		if (t - this.#n >= of && t - this.#r >= cf && (this.#i ??= this.#a().catch(() => {
			this.#r = this.now();
		}).finally(() => {
			this.#i = null;
		}), await this.#i), !this.#e || this.now() - this.#n > sf) return null;
		let n = { ...this.#e }, r = n.xau;
		r && (n.xau = [
			e === null ? null : Math.round((r[0] - e) * 10) / 10,
			r[1],
			r[2]
		]);
		let i = {};
		for (let e of af) {
			let t = i[e.id] = this.#t[e.id] ?? e.idx.k, r = n[e.id];
			r && (n[e.id] = [
				Math.round(r[0] * t * 10) / 10,
				r[1],
				r[2]
			]);
		}
		return {
			at: this.#n,
			off: e,
			k: i,
			m: n
		};
	}
	async #a() {
		let e = this.now() + lf, t = this.gate, n = () => this.now() < e;
		for (await t.take(!1, n, 2); t.full(2);) {
			if (!n()) throw Error("額度滿了");
			await new Promise((e) => setTimeout(e, 100));
		}
		let r = af.map(async (e) => {
			try {
				let t = await this.fetcher(`https://www.okx.com/api/v5/market/index-tickers?instId=${e.idx.inst}`, { signal: AbortSignal.timeout(4e3) });
				return [e.id, Number((await t.json()).data[0].idxPx)];
			} catch {
				return [e.id, NaN];
			}
		}), i;
		t.sent(2);
		try {
			i = await this.fetcher(nf, { signal: AbortSignal.timeout(8e3) });
		} finally {
			t.back(Number(i?.headers.get("x-mbx-used-weight-1m")) || 0, 2);
		}
		if ((i.status === 429 || i.status === 418) && t.block(Math.min(7200, Number(i.headers.get("retry-after")) || (i.status === 418 ? 300 : 30)) * 1e3), !i.ok) throw Error(String(i.status));
		let a = {};
		for (let e of await i.json()) {
			let t = rf.get(e.symbol), n = Number(e.lastPrice);
			t && n > 0 && (a[t] = [
				n,
				Number(e.priceChangePercent),
				Number(e.quoteVolume)
			]);
		}
		if (!Object.keys(a).length) throw Error("空的");
		for (let [e, t] of await Promise.all(r)) a[e] && t > 0 && (this.#t[e] = t / a[e][0]);
		this.#e = a, this.#n = this.now();
	}
}, df = (e, t = Date.now()) => {
	let n = e?.cur?.() ?? null;
	if (n !== null) return n;
	let r = e?.known ? e.d.cps[e.d.cps.length - 1] : null;
	return r && t - Math.max(r[0], e.d.at) < 432e6 ? e.slow(t) : null;
}, G = "ref", ep = (e) => new Promise((t) => setTimeout(t, e)), K = !1, tp = "", q = null, J = !1, np = Date.now(), rp = {}, ip = (e) => {
	rp[e] ??= Date.now() - np;
}, Y = new aa({
	perMin: 95,
	bg: 72
}), ap = (e) => di(e), op, sp = new Promise((e) => {
	op = e;
});
async function cp(e) {
	K = e.lite, e.bg && Object.assign(Y, {
		bg: e.bg,
		perMin: e.bg + 15
	});
	try {
		let t = await fetch(`${e.base}x/ok`, { signal: AbortSignal.timeout(2500) });
		t.ok && (await t.text()).trim() === "edge1" && (tp = `${e.base}x/`);
	} catch {}
	if (q = new sr({
		edge: tp,
		onLimit: (e) => Y.block(e)
	}), navigator.locks) {
		let e, t = new Promise((t) => {
			e = t;
		});
		navigator.locks.request("orderflow-data", () => (J && (J = !1, Object.assign(Y, {
			perMin: 95,
			bg: 72
		})), e(!0), new Promise(() => {}))).catch(() => e(!0)), await Promise.race([t, ep(300)]) || (J = !0, Object.assign(Y, {
			perMin: 25,
			bg: 10
		}));
	}
	le(() => !J), setTimeout(() => void de(), 6e4), op();
}
var lp = null, up = null;
function dp(e) {
	if (e.base.c.running) try {
		e.saved();
		for (let t of e.venues) t.save(!0);
	} catch {}
}
function em() {
	let e = `${G}/gold`, t = `${e}/v2`;
	if (!m(t)) {
		for (let t of ["cfd.json", "days.json"]) try {
			y(`${e}/${t}`);
		} catch {}
		g(t, "2");
	}
	return new ou(e, { min: new id(e, {
		fetcher: q.fetch,
		gate: Y
	}) });
}
var tm = (e, t) => Promise.race([(async () => {
	for (let t of [...e].sort().reverse()) await Q.min.ensure(t);
})(), ep(t)]), nm = (e) => class extends e {
	holes() {
		return [];
	}
	filling() {
		return !1;
	}
	get ready() {
		return !0;
	}
	set ready(e) {}
};
async function rm() {
	return lp ??= (async () => {
		await sp, await x(`${G}/venues`), await x(`${G}/mix`), await x(`${G}/base`), await x(`${G}/gold`), ip("load");
		let e = Q ??= em();
		up = new nl(`${G}/gold`, {
			cfd: e,
			fetch: q.fetch
		}), e.min.start(), e.min.ensure(e.min.want(1)[0]).then(() => {
			up.start(), ip("cfd");
		});
		let t = new ac(G, {
			cfd: e,
			thin: !0,
			Base: eo,
			Venues: [ls, ...tp ? [us, ds] : [nm(us), nm(ds)]],
			idleMs: K ? 3e4 : 6e5,
			settleMs: 6e3,
			gapMs: 2e4,
			soonMs: 2500,
			venue: {
				keepDays: K ? 2 : 4,
				fetcher: q.fetch
			},
			base: {
				days: K ? 4 : 8,
				gate: Y,
				fetcher: q.fetch,
				unzip: ap,
				holdMs: 8e3,
				onHeal: (e) => t.healed(e)
			}
		});
		e.onFirst = () => t.shifted(), t.start(), setTimeout(() => dp(t), 12e3), setInterval(() => dp(t), 45e3);
		let n = setInterval(() => {
			t.base.c.running && t.base.files().length && ip("base");
			for (let e of t.venues) e.ready && ip(e.id);
			cm(t.files()) && (ip("built"), clearInterval(n));
		}, 50);
		return t;
	})();
}
var X = /* @__PURE__ */ new Map(), im = /* @__PURE__ */ new Map();
async function am(e) {
	if (await sp, X.has(e)) return X.get(e);
	let t = `${G}/crypto/${e}`;
	if (await x(t), K && (P[e].days = Math.min(P[e].days, P[e].idx ? 5 : 2)), X.has(e)) return X.get(e);
	let n = new (P[e].idx ? ef : sa)(t, e, {
		gate: Y,
		fetcher: q.fetch,
		unzip: ap,
		holdMs: 8e3,
		idleMs: K ? 2e4 : 3e5
	});
	X.set(e, n);
	let r = () => {
		if (n.running) try {
			n.saved();
		} catch {}
	};
	setTimeout(r, 12e3);
	let i = setInterval(() => X.get(e) === n ? r() : clearInterval(i), 6e4);
	return n;
}
setInterval(() => {
	for (let [e, t] of X) !t.running && !t.watched && t.used && (X.delete(e), ce().then(() => {
		X.has(e) || se(`${G}/crypto/${e}`);
	}));
}, 3e4);
var Z = (e) => Object.hasOwn(P, e ?? "") && e !== "xau-b", om = null, Q = null;
async function sm() {
	return Q || await x(`${G}/gold`).catch(() => {}), (Q ??= em()).min.ensure(Q.min.want(1)[0]), df(Q);
}
var $ = (e, t = 200) => ({
	status: t,
	type: "application/json",
	body: JSON.stringify(e)
}), cm = (e) => e.length && !e[0].boot?.endsWith("-pre");
async function lm(e, t) {
	let n = e.searchParams.get("mkt") ?? "xau", r = e.pathname;
	if (r === "/api/files") {
		let e = Z(n), r = e ? await am(n) : await rm();
		e && !r.running && (r.used = !0, r.start());
		let i = r.files().length > 0;
		for (let e = 0; !cm(r.files()) && e < (i || t ? 160 : 0); e++) await ep(50);
		let a = r.files();
		return cm(a) ? (e || await tm(a.map((e) => /\d{8}/.exec(e.name)[0]), 12e3), $(a)) : $([]);
	}
	if (r === "/api/ref/tickers") {
		await sp;
		let e = await (om ??= new uf({
			gate: Y,
			fetcher: q.fetch
		})).get(await sm());
		return e ? $(e) : $({ error: "幣安行情現在拿不到" }, 503);
	}
	if (r === "/api/ref/days") {
		if (!Z(n)) {
			await rm();
			let e = T(Date.now());
			for (let t = 0; e && !up.d.opens[e] && t < 60; t++) await ep(100);
			return $(up.get());
		}
		await sp;
		let e = im.get(n);
		return e || (await am(n), im.set(n, e = new (P[n].idx ? tf : ca)(`${G}/crypto/${n}`, n, { fetcher: q.fetch }))), $(await e.get());
	}
	let i = /^\/api\/ref\/([A-Z0-9]{1,12})_trades_(\d{8})\.json$/.exec(r);
	if (i) {
		let e = i[1].toLowerCase(), t = (e === "xau" ? await rm() : Z(e) ? await am(e) : null)?.body(i[2]);
		return t ? {
			status: 200,
			type: "application/json",
			body: t.slice().buffer
		} : $({ error: "沒有這個檔" }, 404);
	}
	return r === "/api/library" ? $([]) : r === "/api/book/info" ? $({
		levels: 250,
		tick: .1,
		ranges: []
	}) : $({ error: "not found" }, 404);
}
async function um(e, t) {
	let n = e.searchParams.get("mkt"), r = (t) => e.searchParams.has(t) ? Number(e.searchParams.get(t)) : NaN, i = () => {}, a = !1, o = 0;
	return e.searchParams.get("source") === "binance" ? ((Z(n) ? am(n) : rm()).then((e) => {
		if (a) return;
		e.used = !0;
		let s = Z(n), c = !s && !tp;
		i = e.attach({
			end() {},
			send: (n, r) => {
				if (n === "status" && r.state === "live" && !s) {
					let t = /・補前面的成交…[^・]*/.exec(e.base.msg)?.[0] ?? "";
					r = {
						...r,
						msg: r.msg + t + (c ? "・開網頁以前的只有 Binance、OKX（約九成的量）" : "")
					};
				}
				t(n, r);
			}
		}, {
			from: r("from") * 1e3,
			after: r("after")
		}), o = setInterval(() => t("beat", { now: Date.now() }), 5e3);
	}), () => {
		a = !0, clearInterval(o), i();
	}) : (t("status", {
		state: "error",
		msg: "網頁版只有真的即時行情，要重看以前的請用回放"
	}), () => {});
}
function dm(e) {
	let t = /* @__PURE__ */ new Map(), n = 0;
	e.onmessage = async ({ data: r }) => {
		if (r.k === "get") {
			let t;
			try {
				t = await lm(new URL(r.url, "http://x"), r.url.startsWith("/api/files") && n++ > 0);
			} catch (e) {
				t = $({ error: String(e?.message ?? e) }, 500);
			}
			e.postMessage({
				k: "res",
				id: r.id,
				...t
			}, t.body instanceof ArrayBuffer ? [t.body] : []);
		} else if (r.k === "live") t.set(r.id, await um(new URL(r.url, "http://x"), (t, n) => e.postMessage({
			k: "ev",
			id: r.id,
			event: t,
			data: n
		})));
		else if (r.k === "close") t.get(r.id)?.(), t.delete(r.id);
		else if (r.k === "bye") {
			for (let e of t.values()) e();
			t.clear(), e.close();
		}
	};
}
self.onmessage = (e) => {
	let t = e.data;
	t.k === "init" ? cp(t) : t.k === "port" ? dm(e.ports[0]) : t.k === "ping" ? self.postMessage({
		k: "pong",
		at: t.at
	}) : t.k === "save" ? (async () => {
		try {
			lp && dp(await lp);
			for (let e of X.values()) e.running && e.saved();
		} catch {}
		await ce();
	})() : t.k === "info" && self.postMessage({
		k: "info",
		edge: !!tp,
		lite: K,
		second: J,
		mb: Math.round(ue() / 1e6),
		used: Y.used,
		T: rp,
		up: Date.now() - np
	});
};
