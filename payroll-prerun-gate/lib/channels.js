'use strict';
const registry = require('../config/channels.json');
function list() { return Array.isArray(registry.channels) ? registry.channels.slice() : []; }
module.exports = { list };
