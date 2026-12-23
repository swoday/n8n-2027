'use strict';
const {canonical}=require('./audit'),{sha256}=require('./sha256');
// Semantic digest of the complete decision configuration actually used.
const configDigest=config=>sha256(canonical(config));
module.exports={configDigest};
