import test from "node:test";
import assert from "node:assert/strict";
import { schedule, blocks, plan, limaDay } from "../src/domain/schedule.js";

const start = new Date("2027-01-04T05:00:00Z");
const rule = schedule.parse({
  days: Array.from({length:7}, (_,day) => ({day,start:"09:00",end:"17:00"})),
  modality:"Presencial",
});

test("30 días de Lima y bloques futuros completos de 60 minutos", () => {
  const rows = blocks(rule,start);
  assert.equal(rows.length,240);
  assert.equal(rows[0].starts_at,"2027-01-04 14:00:00");
  assert.equal(rows.at(-1).ends_at,"2027-02-02 22:00:00");
  assert.equal(limaDay(+start - 1),"2027-01-03");
  assert.equal(blocks(rule,new Date("2027-01-04T14:00:00Z")).length,239);
  const existing = rows.map((b,id) => ({...b,id,listed:1,recurring:1}));
  assert.equal(plan(rule,start,existing).add.length,0);
  assert.equal(plan(rule,new Date(+start+86400000),existing.slice(8)).add.length,8);
});

test("excluye descansos, ausencias y fracciones insuficientes", () => {
  const monday = {day:1,start:"09:00",end:"18:00",breaks:[{start:"13:00",end:"14:00"}]};
  const config = {...rule,days:[monday],absences:[{from:"2027-01-11",to:"2027-01-11"}]};
  const rows = blocks(config,start);
  assert.equal(rows.length,32);
  assert.equal(rows[4].starts_at,"2027-01-04 19:00:00");
  assert.equal(blocks({...config,duration:45},start).length,40);
  assert.throws(() => schedule.parse({...rule,days:[monday,monday]}));
  assert.throws(() => schedule.parse({...rule,days:[{...monday,breaks:[...monday.breaks,...monday.breaks]}]}));
});

test("los cambios conservan las citas y los bloques manuales", () => {
  const rows = blocks(rule,start).slice(0,3).map((b,id) => ({...b,id,listed:1,occupied:id===0,recurring:id!==1}));
  const changes = plan({...rule,duration:30},start,rows);
  assert.deepEqual(changes.hide,[2]);
  assert.equal(changes.skipped,4);
  assert.equal(changes.add[0].starts_at,rows[2].starts_at);
});
