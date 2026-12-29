'use strict';
// Node 24's non-isolated test runner imports a directory argument as ESM.
// Resolve only this suite's directory to its CommonJS entrypoint.
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url');
const directory=pathToFileURL(__dirname).href;
if(registerHooks)registerHooks({resolve(specifier,context,next){return next(specifier===directory||specifier===directory+'/'?directory+'/index.js':specifier,context);}});
