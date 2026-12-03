'use strict';
require('./check-fluenvia-rollout.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const ui=fs.readFileSync('assets/fluenvia-classroom.js','utf8');
assert.ok(!/localStorage|sessionStorage|fetch\(|supabase|\.request\(|password|token\(|service_role/.test(ui),'Presentation adapter does not own auth, network or storage');
const loader=fs.readFileSync('assets/gostudy-ielts-reading.js','utf8');
assert.ok(loader.indexOf('payload=data.lesson_payload')<loader.indexOf('loadScript(document.body.dataset.classroomPresentationScript)'),'The optional UI initializes only after the existing private lesson fetch and validation');
console.log('Private IELTS route and auth settings unchanged; UI after authorized payload, data-free adapter.');
