'use strict';
const route=reasons=>reasons.length?'HOLD_PROOF_REVIEW':'READY_FOR_PRINT_RELEASE_SIGNOFF';
module.exports={route};
