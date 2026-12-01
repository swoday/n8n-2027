'use strict';
const fs=require('node:fs');const path=require('node:path');
function loadFixtures(root=path.join(__dirname,'..')) {return {inputs:JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/inputs.json'),'utf8')),suppliers:JSON.parse(fs.readFileSync(path.join(root,'fixtures/suppliers.json'),'utf8')),history:JSON.parse(fs.readFileSync(path.join(root,'fixtures/history.json'),'utf8')),hashKey:fs.readFileSync(path.join(root,'config/fixture-hash-key.txt'),'utf8')};}
module.exports={loadFixtures};
