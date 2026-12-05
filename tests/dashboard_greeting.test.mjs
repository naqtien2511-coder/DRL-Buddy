import test from 'node:test';
import assert from 'node:assert/strict';
import {shortGreetingName, dashboardGreeting} from '../frontend/src/components/dashboardGreeting.mjs';

test('signed-in display name becomes a friendly short name, without mutating identity',()=>{
 const user={display_name:'Harry Cooper (Quang Tiến)',username:'fixture',email:'fixture@example.test'};
 assert.equal(shortGreetingName(user),'Harry');
 assert.equal(user.display_name,'Harry Cooper (Quang Tiến)');
 assert.equal(shortGreetingName({display_name:'  Linh\n Nguyễn  '}),'Linh');
 assert.equal(shortGreetingName({display_name:'Mai（tên phụ）'}),'Mai');
 assert.equal(shortGreetingName({username:'buddy'}),'buddy');
});

test('greeting respects morning/afternoon/evening boundaries and never hardcodes Harry',()=>{
 for(const hour of [0,9,11])assert.equal(dashboardGreeting('Harry',hour),'Chào buổi sáng, Harry!');
 for(const hour of [12,14,17])assert.equal(dashboardGreeting('Linh',hour),'Chào buổi chiều, Linh!');
 for(const hour of [18,21,23])assert.equal(dashboardGreeting('An',hour),'Chào buổi tối, An!');
 assert.equal(dashboardGreeting('',9),'Chào buổi sáng!');
});

test('guest/email-only/malformed identity cannot be mistaken for the shared student profile',()=>{
 assert.equal(shortGreetingName(null),'');
 assert.equal(shortGreetingName({email:'private@example.test'}),'');
 assert.equal(shortGreetingName({display_name:'private@example.test'}),'');
 assert.equal(shortGreetingName({display_name:'https://example.test'}),'');
 assert.equal(shortGreetingName({display_name:123}),'');
 assert.equal(shortGreetingName({display_name:'(nickname only)'}),'');
 assert.equal(Array.from(shortGreetingName({display_name:'A'.repeat(200)})).length,25);
});
