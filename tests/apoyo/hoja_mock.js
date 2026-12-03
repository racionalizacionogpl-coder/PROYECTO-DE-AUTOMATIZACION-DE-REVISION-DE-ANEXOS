// Mock de Sheet con celdas combinadas, suficiente para actualizarProductosFinalesCore_.
function crearHoja(valores, merges) {   // valores[fila][col] 1-based, merges [[r1,c1,r2,c2]]
  const M = merges.map(m => m.slice());
  const val = (r, c) => (valores[r] && valores[r][c] !== undefined) ? valores[r][c] : "";
  const dentro = (m, r, c) => r >= m[0] && r <= m[2] && c >= m[1] && c <= m[3];
  function rango(r, c, nr, nc) {
    nr = nr || 1; nc = nc || 1;
    const self = {
      getRow: () => r, getNumRows: () => nr,
      getValues: () => { const o = []; for (let i = 0; i < nr; i++) { const f = []; for (let j = 0; j < nc; j++) f.push(val(r + i, c + j)); o.push(f); } return o; },
      getValue: () => val(r, c),
      setValue: v => { (valores[r] = valores[r] || {})[c] = v; return self; },
      isPartOfMerge: () => M.some(m => dentro(m, r, c)),
      getMergedRanges: () => M.filter(m => !(m[2] < r || m[0] > r + nr - 1 || m[3] < c || m[1] > c + nc - 1))
                              .map(m => Object.assign(rango(m[0], m[1], m[2] - m[0] + 1, m[3] - m[1] + 1), { __m: m })),
      breakApart: () => { if (self.__m) { const i = M.indexOf(self.__m); if (i >= 0) M.splice(i, 1); } else { for (let i = M.length - 1; i >= 0; i--) { const m = M[i]; if (m[0] >= r && m[2] <= r + nr - 1 && m[1] >= c && m[3] <= c + nc - 1) M.splice(i, 1); } } return self; },
      merge: () => { M.push([r, c, r + nr - 1, c + nc - 1]); return self; },
      setWrap: () => self
    };
    return self;
  }
  return { getRange: rango, getLastRow: () => Math.max(...Object.keys(valores).map(Number)),
           getName: () => "F02_FDCP", autoResizeRows: () => {}, __merges: M, __val: val };
}
module.exports = { crearHoja };
