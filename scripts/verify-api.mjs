import assert from "node:assert/strict";

const base = process.env.PAWCARE_API_URL || "http://localhost:8080/api";
let passed = 0;
const pick = (record, keys) => Object.fromEntries(keys.map((key) => [key, record[key]]));
const staySummary = (stay) => pick(stay, ["id", "petName", "kennelType", "checkInDate", "nights", "totalPrice", "status", "rescheduleCount", "totalFee", "discount", "finalAmount"]);

async function request(label, method, path, body, status, verify = () => {}, summarize = (data) => data) {
  const response = await fetch(base + path, {
    method, headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  assert.equal(response.status, status, label + ": " + JSON.stringify(data));
  if (status >= 400) assert.equal(typeof data.error, "string");
  verify(data);
  passed++;
  console.log(JSON.stringify({ label, input: { method, path, ...(body === undefined ? {} : { body }) }, status: response.status, output: summarize(data) }));
  return data;
}
const get = (label, path, status, verify, summarize) => request(label, "GET", path, undefined, status, verify, summarize);
const post = (label, path, body, status, verify, summarize) => request(label, "POST", path, body, status, verify, summarize);
const check = (expected) => (data) => assert.deepEqual(pick(data, Object.keys(expected)), expected);
const createBody = { petName: "TestPet", ownerName: "TestOwner", kennelType: "SMALL", checkInDate: "2026-12-24", nights: 2 };
const create = (label, changed, status, verify) => post(label, "/stays", { ...createBody, ...changed }, status, verify, status === 201 ? staySummary : undefined);
const reschedule = (label, id, newDate, status, verify) => post(label, "/stays/" + id + "/reschedule", { newDate }, status, verify,
  status === 200 ? (data) => ({ stay: staySummary(data.stay), fee: data.fee, history: data.history }) : undefined);

console.log("## Vấn đề 1");
await get("Health", "/health", 200, check({ok: true, today: "2026-12-20"}));
await get("9 seed stays in ID order", "/stays", 200, (data) => assert.deepEqual(data.map(s => s.id), [1,2,3,4,5,6,7,8,9]), (data) => data.map(s => pick(s, ["id","petName","status"])));
await get("Trim and case-insensitive name", "/stays?petName=%20mIlO%20", 200, (data) => assert.deepEqual(data.map(s => s.id), [1]));
await get("Substring and status combination", "/stays?petName=il&status=BOOKED", 200, (data) => assert.deepEqual(data.map(s => s.id), [1]));
await get("Status COMPLETED", "/stays?status=COMPLETED", 200, (data) => assert.deepEqual(data.map(s => s.id), [5]));
await get("Invalid status", "/stays?status=INVALID", 400);
await get("Empty explicit status", "/stays?status=", 400);
const created = await create("Create SMALL", {petName: " TestPet "}, 201, check({petName:"TestPet",totalPrice:400000,status:"BOOKED",nights:2}));
await create("Empty name", {petName:"  "}, 400);
await create("Empty owner", {ownerName:""}, 400);
await create("Invalid kennel", {kennelType:"MEDIUM"}, 400);
await create("Impossible date", {checkInDate:"2026-02-31"}, 400);
await create("Wrong format", {checkInDate:"2026-12-2"}, 400);
await create("Past date", {checkInDate:"2026-12-19"}, 400);
await create("Zero nights", {nights:0}, 400);
await create("31 nights", {nights:31}, 400);
await create("Fractional nights", {nights:1.5}, 400);
await create("String nights", {nights:"2"}, 400);
await create("Full SMALL capacity", {checkInDate:"2026-12-26"}, 409);
const large = await create("LARGE on full SMALL date", {kennelType:"LARGE",checkInDate:"2026-12-26",nights:1}, 201, check({totalPrice:250000,status:"BOOKED"}));
await post("Cancel booked stay", "/stays/"+created.id+"/cancel", undefined, 200, check({status:"CANCELLED"}), staySummary);
await get("Cancelled row still present", "/stays?petName=TestPet&status=CANCELLED", 200, (data) => assert.deepEqual(data.map(s => s.id), [created.id]), (data) => data.map(staySummary));
await post("Cancel already cancelled", "/stays/4/cancel", undefined, 409);
await post("Cancel completed", "/stays/5/cancel", undefined, 409);
await post("Cancel missing", "/stays/9999/cancel", undefined, 404);

console.log("## Vấn đề 2");
await reschedule("Target SMALL capacity full", 1, "2026-12-26", 409);
await reschedule("Same date", 1, "2026-12-25", 400);
await reschedule("Past new date", 1, "2026-12-19", 400);
await reschedule("Impossible new date", 1, "2026-02-31", 400);
await reschedule("Invalid new date format", 1, "2026-1-01", 400);
await reschedule("Free first change", 1, "2026-12-27", 200, (data) => { assert.equal(data.fee,0); assert.equal(data.history[0].daysBefore,5); assert.equal(data.stay.rescheduleCount,1); });
await reschedule("Free second change", 1, "2026-12-28", 200, (data) => { assert.equal(data.fee,0); assert.equal(data.history.length,2); assert.equal(data.stay.rescheduleCount,2); });
await reschedule("Third change rejected", 1, "2026-12-29", 409);
await reschedule("15% fee, 2 days before", 2, "2026-12-29", 200, (data) => { assert.equal(data.fee,90000); assert.equal(data.stay.totalFee,90000); assert.equal(data.history[0].daysBefore,2); });
await reschedule("30% fee on same day, LARGE capacity separate", 3, "2026-12-26", 200, (data) => { assert.equal(data.fee,150000); assert.equal(data.history[0].daysBefore,0); });
await reschedule("Cancelled stays cannot change", 4, "2026-12-29", 409);
await reschedule("Completed stays cannot change", 5, "2026-12-29", 409);
await reschedule("Missing stay", 9999, "2026-12-29", 404);
await get("History persisted for Milo", "/stays/1/history", 200, (data) => assert.equal(data.length,2));
await get("History persisted for Bong", "/stays/2/history", 200, (data) => assert.equal(data[0].fee,90000));
await get("Missing history", "/stays/9999/history", 404);
const near = await create("One-day advance case", {checkInDate:"2026-12-21",nights:2}, 201, check({totalPrice:400000}));
await reschedule("15% one day before", near.id, "2026-12-20", 200, (data) => { assert.equal(data.fee,60000); assert.equal(data.history[0].daysBefore,1); });
await reschedule("Accumulate 15% + 30%", near.id, "2026-12-23", 200, (data) => { assert.equal(data.fee,120000); assert.equal(data.stay.totalFee,180000); assert.equal(data.history.length,2); });

console.log("## Vấn đề 3");
await post("Invalid loyalty code", "/stays/2/complete", {loyaltyCode:"BAD"}, 400);
await post("PAW10 requires 2 nights", "/stays/6/complete", {loyaltyCode:"PAW10"}, 400);
await post("Complete with PAW10 and reschedule fee", "/stays/2/complete", {loyaltyCode:"PAW10"}, 200, check({status:"COMPLETED",totalPrice:600000,totalFee:90000,discount:60000,finalAmount:630000}), staySummary);
await post("Cancel completed after payment", "/stays/2/cancel", undefined, 409);
await reschedule("Change completed after payment", 2, "2026-12-30", 409);
await post("Complete twice", "/stays/2/complete", {}, 409);
await post("Complete cancelled", "/stays/4/complete", {}, 409);
await post("Complete missing", "/stays/9999/complete", {}, 404);
await post("Complete without code", "/stays/"+large.id+"/complete", undefined, 200, check({discount:0,finalAmount:250000,status:"COMPLETED"}), staySummary);
const expensive = await create("30 night LARGE", {kennelType:"LARGE",checkInDate:"2026-12-30",nights:30}, 201, check({totalPrice:7500000}));
await post("PAW10 maximum discount", "/stays/"+expensive.id+"/complete", {loyaltyCode:"PAW10"}, 200, check({discount:100000,finalAmount:7400000}), staySummary);
await get("Report Dec 29", "/reports/daily?date=2026-12-29", 200, check({small:{used:0,available:4,total:4},large:{used:0,available:4,total:4},completedCount:1,totalPrice:600000,totalFee:90000,discount:60000,finalAmount:630000}));
await get("Report Dec 26", "/reports/daily?date=2026-12-26", 200, check({small:{used:4,available:0,total:4},large:{used:1,available:3,total:4},completedCount:1,totalPrice:250000,totalFee:0,discount:0,finalAmount:250000}));
await get("Historical completed seed Max", "/reports/daily?date=2026-12-15", 200, check({completedCount:1,finalAmount:500000}));
await get("Empty report date", "/reports/daily?date=2027-01-01", 200, check({small:{used:0,available:4,total:4},large:{used:0,available:4,total:4},completedCount:0,totalPrice:0,totalFee:0,discount:0,finalAmount:0}));
await get("Missing report date", "/reports/daily", 400);
await get("Invalid report format", "/reports/daily?date=2026-1-01", 400);
await get("Impossible report date", "/reports/daily?date=2026-02-31", 400);

await get("Valid early calendar date", "/reports/daily?date=0001-01-01", 200, check({completedCount:0,finalAmount:0}));
await get("Year zero is invalid", "/reports/daily?date=0000-01-01", 400);

console.log("## Concurrent capacity");
const concurrentBody = { ...createBody, checkInDate: "2026-12-31", nights: 1 };
const simultaneous = await Promise.all(Array.from({length:5}, (_, index) => fetch(base+"/stays", {
  method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({...concurrentBody,petName:"Concurrent"+index})
})));
const statuses = simultaneous.map(response => response.status).sort();
assert.deepEqual(statuses,[201,201,201,201,409]);
console.log(JSON.stringify({label:"5 concurrent creates for SMALL",input:{method:"POST",path:"/stays",bodies:Array.from({length:5}, (_, index) => ({...concurrentBody,petName:"Concurrent"+index}))},statuses}));
passed++;
await get("Capacity remains exactly four", "/reports/daily?date=2026-12-31", 200, check({small:{used:4,available:0,total:4}}));
console.log("PASS: " + passed + " assertions/cases");
