/* Meter bunyi: pemberat A & C, RMS setiap blok ~125 ms */
class SLM extends AudioWorkletProcessor {
  constructor(o) {
    super(); const p = o.processorOptions; this.p = p;
    this.zA = p.A.map(() => [0, 0]); this.zC = p.C.map(() => [0, 0]);
    this.N = Math.round(sampleRate * .125); this.reset();
  }
  reset() { this.n = 0; this.s = 0; this.pk = 0; this.clip = false; }
  run(S, z, x) { for (let i = 0; i < S.length; i++) { const c = S[i], m = z[i], y = c[0] * x + c[1] * m[0] - c[2] * m[1]; m[0] = x; m[1] = y; x = y; } return x; }
  process(inp) {
    const ch = inp[0] && inp[0][0]; if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      const x = ch[i]; if (Math.abs(x) >= .999) this.clip = true;
      const a = this.run(this.p.A, this.zA, x) * this.p.gA, c = Math.abs(this.run(this.p.C, this.zC, x) * this.p.gC);
      this.s += a * a; if (c > this.pk) this.pk = c;
      if (++this.n >= this.N) { this.port.postMessage({ ms: this.s / this.n, pk: this.pk, clip: this.clip }); this.reset(); }
    }
    return true;
  }
}
registerProcessor('slm', SLM);
