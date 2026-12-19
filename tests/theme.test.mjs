import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../src/theme.js',import.meta.url),'utf8');

function fixture({saved, dark=false, storageBlocked=false}={}){
 const writes=[];
 const meta={};
 const root={dataset:{},style:{}};
 const selectors=Array.from({length:2},()=>({
  addEventListener(event,callback){assert.equal(event,'change');this.change=callback},
 }));
 const system={
  matches:dark,
  addEventListener(event,callback){assert.equal(event,'change');this.change=callback},
 };
 runInNewContext(source,{
  document:{documentElement:root,querySelector:()=>meta,querySelectorAll:()=>selectors},
  matchMedia:query=>{assert.equal(query,'(prefers-color-scheme: dark)');return system},
  localStorage:{
   getItem(key){assert.equal(key,'hyjobs-theme');if(storageBlocked)throw Error('storage disabled');return saved},
   setItem(key,value){if(storageBlocked)throw Error('storage disabled');writes.push([key,value])},
  },
 });
 return {
  writes,
  os(dark){system.matches=dark;system.change()},
  choose(value){selectors[0].value=value;selectors[0].change()},
  expect(mode,theme){
   assert.deepEqual(selectors.map(s=>s.value),[mode,mode]);
   assert.equal(root.dataset.theme,theme);
   assert.equal(root.style.colorScheme,theme);
   assert.equal(meta.content,theme==='dark'?'#0f1b28':'#eef4fa');
  },
 };
}

test('Theo hệ thống: bỏ giá trị lưu không hợp lệ và phản ứng đổi màu hệ điều hành',()=>{
 const qa=fixture({saved:'unsupported'});
 qa.expect('system','light');
 qa.os(true);
 qa.expect('system','dark');
 assert.deepEqual(qa.writes,[]);
});

test('Chế độ chọn tay không bị hệ điều hành ghi đè; cả hai bộ chọn đồng bộ',()=>{
 const qa=fixture({saved:'light',dark:true});
 qa.expect('light','light');
 qa.choose('dark');
 qa.os(false);
 qa.expect('dark','dark');
 qa.choose('system');
 qa.expect('system','light');
 assert.deepEqual(qa.writes,[['hyjobs-theme','dark'],['hyjobs-theme','system']]);
});

test('Chặn localStorage vẫn đổi được giao diện trong phiên',()=>{
 const qa=fixture({storageBlocked:true,dark:true});
 qa.expect('system','dark');
 qa.choose('light');
 qa.expect('light','light');
 assert.deepEqual(qa.writes,[]);
});
