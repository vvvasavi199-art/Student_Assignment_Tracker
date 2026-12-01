import {spawn} from 'node:child_process';
const children=['server','client'].map(dir=>spawn(process.platform==='win32'?'npm.cmd':'npm',['run','dev','--prefix',dir],{stdio:'inherit',shell:process.platform==='win32'}));
for(const child of children) child.on('exit',code=>{for(const c of children)c.kill();process.exitCode=code||0;});
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>children.forEach(c=>c.kill()));
