// math-utils.js
// Portable JS port of the T_d methods from Keto_Cta.MathUtils.cs
// for reuse across models (overdose projections, energy/GDP, population dynamics, etc.)
// Core formula from the T_d vs Half-Life image:
//   For growth (v2 > v1): T_d = dt * ln(2) / ln(v2/v1)
//   For regression: negative T_d representing half-life

window.MathUtils = {
    /**
     * Time to double (positive Td) or half-life (negative Td).
     * dt = interval (e.g. 1 year). Matches C# MathUtils.Td exactly.
     */
    Td(v1, v2, dt = 1.0) {
        if (Math.abs(v1 - v2) < 1e-8) return { td: 0.0, isInfinite: true };
        if (v1 <= 0 || v2 <= 0) return { td: NaN, isInfinite: false };
        const ratio = v2 / v1;
        let result;
        if (ratio > 1) {
            result = dt * Math.log(2) / Math.log(ratio);
        } else {
            result = -(dt * Math.log(2) / Math.log(1 / ratio));
        }
        return { td: result, isInfinite: false };
    },

    /**
     * Predict future value using a Td result object.
     * Matches C# MathUtils.DblPredict.
     */
    DblPredict(tdObj, baseline, years = 1) {
        if (isNaN(tdObj.td)) return NaN;
        if (tdObj.td === 0) return baseline;
        let r;
        if (tdObj.td > 0) {
            r = Math.log(2) / tdObj.td;
        } else {
            r = Math.log(0.5) / -tdObj.td;
        }
        return baseline * Math.exp(years * r);
    },

    /**
     * Compound annual rate between two values dt years apart: (v2 / v1)^(1/dt) - 1.
     * Returns NaN if a value or dt is not positive.
     */
    CompoundRate(v1, v2, dt) {
        if (!(v1 > 0) || !(v2 > 0) || !(dt > 0)) return NaN;
        return Math.pow(v2 / v1, 1 / dt) - 1;
    },

    /**
     * Doubling time (rate > 0) or half-life (rate < 0) in years for a compound annual rate:
     * ln(2) / |ln(1 + rate)|. Returns { kind: 'double' | 'half' | 'flat' | 'none', years }.
     * No "stable" cutoff is applied here; the caller decides how to show long times.
     */
    DoublingOrHalfLife(rate) {
        if (!isFinite(rate) || rate <= -1) return { kind: 'none', years: NaN };
        const l = Math.log(1 + rate);
        if (Math.abs(l) < 1e-12) return { kind: 'flat', years: Infinity };
        return { kind: l > 0 ? 'double' : 'half', years: Math.LN2 / Math.abs(l) };
    },

    /**
     * When series S (currently s) would pass series F (currently f), if both keep compounding
     * at their annual rates rS and rF: t = ln(f / s) / ln((1 + rS) / (1 + rF)), in years from
     * the year of f and s. Only meaningful if f > s and rS > rF.
     * Returns { status: 'already' | 'none' | 'future', years }.
     */
    CrossoverYears(f, s, rF, rS) {
        if (!(f > 0) || !(s > 0) || !isFinite(rF) || !isFinite(rS)) return { status: 'none', years: NaN };
        if (s >= f) return { status: 'already', years: 0 };
        if (!(rS > rF)) return { status: 'none', years: Infinity };
        return { status: 'future', years: Math.log(f / s) / Math.log((1 + rS) / (1 + rF)) };
    }
};
