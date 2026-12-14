(function () {
  'use strict';

  // マスの中心を整数座標、全体とBの対称中心の2倍を C, C-D とする。
  const key = (x, y) => `${x},${y}`;

  function components(cells) {
    const rest = new Set(cells.map(([x, y]) => key(x, y)));
    const parts = [];
    for (const [x, y] of cells) {
      if (!rest.delete(key(x, y))) continue;
      const part = [[x, y]];
      for (let i = 0; i < part.length; i++) {
        const [u, v] = part[i];
        for (const [a, b] of [
          [u - 1, v],
          [u + 1, v],
          [u, v - 1],
          [u, v + 1],
        ]) {
          if (rest.delete(key(a, b))) part.push([a, b]);
        }
      }
      parts.push(part);
    }
    return parts;
  }

  function gcd(a, b) {
    return b ? gcd(b, a % b) : a;
  }

  function maxSteps(w, h, dx, dy) {
    return Math.floor(Math.min(w / Math.abs(dx), h / Math.abs(dy)));
  }

  // 中心を結ぶ向きに垂直な射影では、全体とBの中心が一致し、差のAも対称。
  // 重心で反転した相手が欠けるマスを1個使って、調べる向きを絞る。
  function* differences(a, w, h, symmetric) {
    const limitX = Math.max(2 * w, w + 1);
    const limitY = Math.max(2 * h, h + 1);
    if (symmetric) {
      for (let dx = -limitX; dx <= limitX; dx++) {
        for (let dy = -limitY; dy <= limitY; dy++) if (dx || dy) yield [dx, dy];
      }
      return;
    }
    const n = a.length;
    const sx = a.reduce((s, [x]) => s + 2 * x, 0);
    const sy = a.reduce((s, [, y]) => s + 2 * y, 0);
    const scaled = new Set(a.map(([x, y]) => key(x * n, y * n)));
    const [px, py] = a.find(([x, y]) => !scaled.has(key(sx - x * n, sy - y * n)));
    const seen = new Set();
    for (const [x, y] of a) {
      const u = n * (px + x) - sx,
        v = n * (py + y) - sy;
      const d = gcd(Math.abs(u), Math.abs(v)) * (u < 0 || (!u && v < 0) ? -1 : 1);
      const dx = u / d,
        dy = v / d;
      const limit = maxSteps(limitX, limitY, dx, dy);
      if (!limit || seen.has(key(dx, dy))) continue;
      seen.add(key(dx, dy));
      const histogram = new Map();
      for (const [i, j] of a) {
        const t = i * dy - j * dx;
        histogram.set(t, (histogram.get(t) ?? 0) + 1);
      }
      const sum = Math.min(...histogram.keys()) + Math.max(...histogram.keys());
      if ([...histogram].some(([t, num]) => histogram.get(sum - t) !== num)) continue;
      for (let k = 1; k <= limit; k++) {
        yield [k * dx, k * dy];
        yield [-k * dx, -k * dy];
      }
    }
  }

  // Dの整数倍の差しかないマスを、代表点からの歩数で並べる。
  function orbits(cells, dx, dy) {
    const groups = new Map();
    for (const [x, y] of cells) {
      const t = Math.floor(dx ? x / dx : y / dy);
      const u = x - t * dx,
        v = y - t * dy;
      const id = key(u, v);
      if (!groups.has(id)) groups.set(id, { u, v, times: [] });
      groups.get(id).times.push(t);
    }
    for (const { times } of groups.values()) times.sort((a, b) => a - b);
    return groups;
  }

  // 今後追加する層と接する可能性のあるマスだけで連結成分を番号付けする。
  function partition(parts, frontier) {
    const ids = new Map();
    for (const part of parts) for (const [x, y] of part) ids.set(key(x, y), part);
    const labels = new Map();
    const signature = frontier.map((id) => {
      const part = ids.get(id);
      if (!labels.has(part)) labels.set(part, labels.size);
      return labels.get(part);
    });
    if (labels.size !== parts.length) return null;
    return signature.join(',');
  }

  function countClass(a, groups, reflected, dx, dy, gap) {
    const starts = orbits(reflected, dx, dy);
    if (starts.size !== groups.size) return 0;
    const intervals = [];
    let lower = -Infinity,
      upper = Infinity;
    // 2回の反転による差分式 b(p)-b(p-D)=a(C-p)-a(p) を軌道ごとに累積。
    // CをkDだけずらすと、水色は反転点から元の点の直前までの区間になる。
    for (const [id, { u, v, times }] of groups) {
      const from = starts.get(id)?.times;
      if (from?.length !== times.length) return 0;
      for (let i = 0; i < times.length; i++) {
        upper = Math.min(upper, times[i] - from[i]);
        if (i) lower = Math.max(lower, times[i - 1] + 1 - from[i]);
        intervals.push({ u, v, first: from[i], last: times[i] });
      }
    }
    let result = 0;
    const seen = new Set();
    for (let k = upper; k >= lower; k--) {
      const b = [];
      for (const { u, v, first, last } of intervals) {
        if (b.length + last - first - k > 200000) throw new RangeError('計算量の上限');
        for (let t = first + k; t < last; t++) b.push([u + t * dx, v + t * dy]);
      }
      if (!b.length) continue;
      const blue = components(b);
      const all = components(a.concat(b));
      if (blue.length === 1 && all.length === 1) {
        // 各軌道にAが1マスなら、Bを (A∪B)-D に置き換え続けて無限に延ばせる。
        if (lower === -Infinity) return Infinity;
        result++;
      }
      if (lower !== -Infinity || k > upper - gap) continue;
      // 完全な層がgap枚そろった後は、次の層との接続だけが変化する。
      // 届かない成分が残るか、同じ接続が繰り返されたら未成立のまま。
      const frontier = [];
      for (let j = k; j < k + gap; j++) {
        for (const [x, y] of reflected) frontier.push(key(x + j * dx, y + j * dy));
      }
      const bp = partition(blue, frontier);
      const up = partition(all, frontier);
      const signature = bp + ';' + up;
      if (bp === null || up === null || seen.has(signature)) break;
      seen.add(signature);
    }
    return result;
  }

  function countCenters(a) {
    if (!a.length) return Infinity;
    const xs = a.map(([x]) => x),
      ys = a.map(([, y]) => y);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    const w = right - left,
      h = bottom - top;
    const pink = new Set(a.map(([x, y]) => key(x, y)));
    const symmetric = a.every(([x, y]) => pink.has(key(left + right - x, top + bottom - y)));
    let result = 0;
    if (symmetric) {
      // 連結な点対称図形なら最上段と最下段が辺で接するように平行移動し、何個でも並べられる。
      if (components(a).length === 1) return Infinity;
      // 同心のBはAの補集合の1成分内にある。外側の成分も1周の余白で判定できる。
      const free = [];
      for (let x = left - 1; x <= right + 1; x++)
        for (let y = top - 1; y <= bottom + 1; y++) {
          if (!pink.has(key(x, y))) free.push([x, y]);
        }
      for (const part of components(free)) {
        const [x, y] = part[0];
        if (part.some(([u, v]) => x + u === left + right && y + v === top + bottom) && components(a.concat(part)).length === 1) {
          result = 1;
          break;
        }
      }
    }
    const [x0, y0] = a[0];
    for (const [dx, dy] of differences(a, w, h, symmetric)) {
      const groups = orbits(a, dx, dy);
      const gap = Math.max(1, maxSteps(w + 1, h + 1, dx, dy));
      // Cは固定した1点とAのいずれかの点の和にDの整数倍を足したもの。
      for (const { u, v } of groups.values()) {
        const reflected = a.map(([x, y]) => [x0 + u - x, y0 + v - y]);
        result += countClass(a, groups, reflected, dx, dy, gap);
        if (result === Infinity) return Infinity;
      }
    }
    return result;
  }

  if (typeof module !== 'undefined') module.exports = { countCenters };
  else
    self.onmessage = ({ data }) => {
      try {
        self.postMessage(countCenters(data));
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        self.postMessage(null);
      }
    };
})();
