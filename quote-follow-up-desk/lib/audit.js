'use strict';
function event(action,reasons=[]){return {action,reasons:[...new Set(reasons)]};}
module.exports={event};
