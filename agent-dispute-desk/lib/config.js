'use strict';

const { isPlainObject, own, toMinor } = require('./formats');
const DEFAULTS = Object.freeze({ min_hours_to_deadline: 48, max_pack_amount: '500.00' });

function isPaused(env) {
  return env === null || typeof env !== 'object' || !Object.hasOwn(env, 'AGENT_DISPUTE_DESK_PAUSED') ||
    env.AGENT_DISPUTE_DESK_PAUSED !== 'false';
}

function readSettings(merchant) {
  const settings = { ...DEFAULTS };
  if (merchant === undefined) return { settings, valid: true };
  if (!isPlainObject(merchant)) return { settings, valid: false };
  const supplied = own(merchant, 'settings');
  if (!Object.hasOwn(merchant, 'settings')) return { settings, valid: true };
  if (!isPlainObject(supplied)) return { settings, valid: false };
  if (Object.hasOwn(supplied, 'min_hours_to_deadline')) {
    const hours = own(supplied, 'min_hours_to_deadline');
    if (!Number.isInteger(hours) || hours < 0) return { settings, valid: false };
    settings.min_hours_to_deadline = hours;
  }
  if (Object.hasOwn(supplied, 'max_pack_amount')) {
    const maximum = own(supplied, 'max_pack_amount');
    if (toMinor(maximum) === null) return { settings, valid: false };
    settings.max_pack_amount = maximum;
  }
  return { settings, valid: true };
}

module.exports = { isPaused, readSettings };
