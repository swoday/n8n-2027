'use strict';
// Node 24's non-isolated test runner imports directory arguments as ESM.
// Resolve only this suite's existing directory entrypoint, preserving its tests.
const {registerHooks}=require('node:module');
const {pathToFileURL}=require('node:url');
const directory=pathToFileURL(__dirname).href;
registerHooks({resolve(specifier,context,nextResolve){
 if(specifier===directory||specifier===directory+'/')return nextResolve(directory+'/index.js',context);
 return nextResolve(specifier,context);
}});
