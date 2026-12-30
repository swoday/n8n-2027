'use strict';
// Resolve the directory entry explicitly for the non-isolated Code test run.
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url');
const directory=pathToFileURL(__dirname).href;
if(registerHooks)registerHooks({resolve(specifier,context,next){return next(specifier===directory||specifier===directory+'/'?directory+'/index.js':specifier,context);}});
