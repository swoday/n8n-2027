'use strict';
const order=['READY_FOR_SIGN_OFF','REVIEW_ENDORSEMENT','REVIEW','HOLD_PAYMENT'];
const hold=new Set(['REQUIRED_LINE_MISSING','EXPIRY_UNREADABLE','LINE_EXPIRED','LINE_DUE_0_7','DATE_CONFLICT','LIMIT_UNREADABLE','LIMIT_BELOW_MINIMUM','ACTIVE_HOLD']);
const review=new Set(['KILL_SWITCH','UNKNOWN_CHANNEL','INPUT_INVALID','REGISTER_UNAVAILABLE','SUB_UNMATCHED','INSURED_UNREADABLE','INSURED_MISMATCH','ISSUE_DATE_UNREADABLE','CURRENCY_UNREADABLE','CURRENCY_MISMATCH','HOLDER_UNREADABLE','HOLDER_MISMATCH','TEXT_UNREADABLE','DOC_NOT_CONFIDENT_COI']);
const endorsement=new Set(['ENDORSEMENT_NOT_LOGGED','ENDORSEMENT_LOG_UNREADABLE','WAIVER_UNREADABLE','HOLD_FLAG_UNREADABLE','TEXT_FLOOR_FLAG','JUDGE_RED_FLAG','JUDGE_LOW_CONFIDENCE','JUDGE_UNAVAILABLE','JUDGE_INVALID']);
const severity=reason=>hold.has(reason)?'HOLD_PAYMENT':review.has(reason)?'REVIEW':endorsement.has(reason)?'REVIEW_ENDORSEMENT':'REVIEW';
function resolve(signals){const reasons=[...new Set(signals.reasons||[])].sort(),floors=[...(signals.floors||[]),...reasons.map(severity)];return {...signals,reasons,status:floors.reduce((s,f)=>order.indexOf(f)>order.indexOf(s)?f:s,'READY_FOR_SIGN_OFF')};}
module.exports={resolve,severity,order};
