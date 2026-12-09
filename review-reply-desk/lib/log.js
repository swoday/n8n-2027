'use strict';
exports.sanitise=r=>Object.fromEntries(['ref','profileId','route','reasons','floorHits','judgeProbabilities','draftBlocked','mode','version','usage','costUsd'].map(k=>[k,r[k]??null]));
