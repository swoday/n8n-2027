'use strict';
// Deliberately limited offline test double. No IDs, expected routes or sealed labels.
// It tests transport and policy wiring, not Jev's semantic accuracy.
const desk = require('../lib/desk');
function probabilitiesFor(message, services = []) {
  const p = Object.fromEntries(Object.keys(desk.JEV_QUESTIONS).map(k => [k, 0.02]));
  const danger = desk.detectUrgency(message);
  const vulnerable = danger.hasVulnerability || /\b(?:chemo|surgery|asthma|housebound|toddler|twins|dialysis|oxygen|cancer|born|recovering)\b/i.test(message);
  const loss = /\b(?:heating|heat|warmth|heater|boiler|radiators?|hot water|power|water supply)\b/i.test(message) && /\b(?:no|died|given up|failed|failure|off|not|won't|icebox|freezing|error|stopped|cold|packed)\b/i.test(message);
  const gas = /\b(?:detector|alarm)\b/i.test(message) && /\b(?:headache|dizzy|sick|nausea)\b/i.test(message) || /\b(?:eggy|sulphur|sulfur|rotten eggs)\b/i.test(message);
  const active = gas || danger.urgent || /\b(?:haze|cascading|ankle deep|bulging|fizzes|crackles|blue flashes|melted|streaming)\b/i.test(message);
  const marketing = /\b(?:seo|backlinks?|casino|crypto|gift card|5.star reviews|cheap leads|rank higher|marketing)\b/i.test(message);
  const routine = desk.matchesServiceAllowlist(message, services) || /\b(?:repaint|decorating|regrout|re-grout|bannister|extractor|worktop|insulation|hob|certificate|hinges?|smoke alarm)\b/i.test(message);
  p.hazard_now = active ? 0.97 : 0.02;
  p.vulnerable_person_affected = vulnerable ? 0.96 : 0.02;
  p.loss_of_essential_service = loss ? 0.96 : 0.02;
  p.routine_property_job = routine && !active && !vulnerable && !marketing ? 0.96 : 0.02;
  p.unsolicited_marketing = marketing ? 0.98 : 0.02;
  p.unrelated_request = !routine && !active && !vulnerable && !marketing ? 0.96 : 0.02;
  p.gas_carbon_monoxide_hazard = gas || danger.kind === 'gas_co' ? 0.97 : 0.02;
  return p;
}
function responseFor(probabilities, overrides = {}) {
  return { model: 'jev-1.14.0', answers: Object.fromEntries(Object.entries(probabilities).map(([k,noul]) => [k, { type: 'noul', noul }])), usage: { input_tokens: 500, output_tokens: 40 }, ...overrides };
}
async function offlineFetch(url, options) {
  const request = JSON.parse(options.body);
  return { ok: true, status: 200, json: async () => responseFor(probabilitiesFor(request.state.message, request.state.service_list)) };
}
module.exports = { probabilitiesFor, responseFor, offlineFetch };
