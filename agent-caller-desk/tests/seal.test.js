'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const keyPath=path.join(__dirname,'../answer-key/reference.jsonl');
test('sealed key bytes unchanged; expectations never parsed by tests',{skip:!fs.existsSync(keyPath)&&'sealed key withheld from the public copy'},()=>{const digest=createHash('sha256').update(fs.readFileSync(path.join(__dirname,'../answer-key/reference.jsonl'))).digest('hex');assert.equal(digest,'1bb4fc051451a362d586c96fa1cc23ffe6c33e3b7937bcaeab8be6b387ca4bdf');});
