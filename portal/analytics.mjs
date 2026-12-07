export const INTENT_ORDER = [
  'Sí, definitivamente la usaría',
  'Probablemente sí, quiero probarla',
  'Tal vez, según las funciones',
  'No, estoy cómodo con lo que uso hoy',
];

const POSITIVE_INTENTS = new Set([
  'Sí, definitivamente la usaría',
  'Probablemente sí, quiero probarla',
]);

export function sanitizeText(value, maxLen = 300) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

export function sanitizeList(value, maxItems = 10, maxLen = 140) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of value) {
    const clean = sanitizeText(raw, maxLen);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
      if (result.length >= maxItems) break;
    }
  }
  return result;
}

export function normalizeSurveyPayload(body) {
  const rol = sanitizeText(body.rol, 100);
  const intencionUso = sanitizeText(body.intencionUso, 100);
  if (!rol || !intencionUso) {
    return { ok: false, error: 'Por favor indica tu rol ministerial y si usarías Biblioteca Pastoral.' };
  }

  return {
    ok: true,
    record: {
      rol,
      frecuencia: sanitizeText(body.frecuencia, 80) || 'No especificada',
      nombre: sanitizeText(body.nombre, 120) || 'Anónimo',
      iglesia: sanitizeText(body.iglesia, 140),
      pais: sanitizeText(body.pais, 80),
      herramientasActuales: sanitizeList(body.herramientasActuales, 10, 140),
      estudioProfundo: sanitizeText(body.estudioProfundo, 140) || 'No especificado',
      usoEnPulpito: sanitizeText(body.usoEnPulpito, 120) || 'No especificado',
      dolores: sanitizeList(body.dolores, 10, 180),
      frustracionActual: sanitizeText(body.frustracionActual, 600),
      intencionUso,
      funcionesValoradas: sanitizeList(body.funcionesValoradas, 10, 160),
      funcionDeseada: sanitizeText(body.funcionDeseada, 600),
      email: sanitizeText(body.email, 140),
    },
  };
}

function rankCounts(counts, total, fixedOrder = null) {
  const safeTotal = total || 1;
  if (fixedOrder) {
    return fixedOrder.map((label) => {
      const count = counts.get(label) || 0;
      return { label, count, pct: total ? Math.round((count / safeTotal) * 100) : 0 };
    });
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, count]) => ({
      label,
      count,
      pct: total ? Math.round((count / safeTotal) * 100) : 0,
    }));
}

function countSingle(surveys, key) {
  const map = new Map();
  for (const s of surveys) {
    const val = typeof s[key] === 'string' && s[key].trim() ? s[key].trim() : null;
    if (val) map.set(val, (map.get(val) || 0) + 1);
  }
  return map;
}

function countMulti(surveys, key) {
  const map = new Map();
  for (const s of surveys) {
    if (!Array.isArray(s[key])) continue;
    for (const item of s[key]) {
      if (typeof item === 'string' && item.trim()) {
        map.set(item.trim(), (map.get(item.trim()) || 0) + 1);
      }
    }
  }
  return map;
}

export function buildResearchAnalytics(visits, surveys) {
  const totalVisits = visits.length;
  const totalSurveys = surveys.length;
  const positiveCount = surveys.filter((s) => POSITIVE_INTENTS.has(s.intencionUso)).length;
  const contactsCount = surveys.filter((s) => typeof s.email === 'string' && s.email.trim().length > 0).length;

  const roles = rankCounts(countSingle(surveys, 'rol'), totalSurveys);
  const dolores = rankCounts(countMulti(surveys, 'dolores'), totalSurveys);

  return {
    summary: {
      totalVisits,
      storeClicks: visits.filter((v) => v.path === '/store/microsoft').length,
      demoVisits: visits.filter((v) => v.path === '/app').length,
      totalSurveys,
      surveyConversionPct: totalVisits ? Math.round((totalSurveys / totalVisits) * 100) : 0,
      adoptionRatePct: totalSurveys ? Math.round((positiveCount / totalSurveys) * 100) : 0,
      contactsCount,
      topRole: roles[0] || { label: 'Sin datos', count: 0, pct: 0 },
      topPain: dolores[0] || { label: 'Sin datos', count: 0, pct: 0 },
    },
    distributions: {
      roles,
      frecuencias: rankCounts(countSingle(surveys, 'frecuencia'), totalSurveys),
      herramientasActuales: rankCounts(countMulti(surveys, 'herramientasActuales'), totalSurveys),
      estudioProfundo: rankCounts(countSingle(surveys, 'estudioProfundo'), totalSurveys),
      usoEnPulpito: rankCounts(countSingle(surveys, 'usoEnPulpito'), totalSurveys),
      dolores,
      intencionUso: rankCounts(countSingle(surveys, 'intencionUso'), totalSurveys, INTENT_ORDER),
      funcionesValoradas: rankCounts(countMulti(surveys, 'funcionesValoradas'), totalSurveys),
    },
  };
}
