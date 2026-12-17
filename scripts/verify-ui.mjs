import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(resolve(process.env.PAWCARE_PLAYWRIGHT || "pawcare-clinic/backend/.gradle/ui-test/node_modules/playwright"));
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PAWCARE_CHROME ? { executablePath: process.env.PAWCARE_CHROME } : {}),
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
const errors = [];
page.on("response", (response) => { if (response.status() >= 400) console.log("HTTP ERROR",response.status(),response.url()); });
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
const row = (name) => page.getByRole("row").filter({ hasText: name });
const checkText = async (locator, expected) => {
  await locator.filter({ hasText: expected }).waitFor({ state: "visible" });
  assert.match(await locator.innerText(), expected);
};
const waitFor = (path, status) => page.waitForResponse(response =>
  response.url().includes(path) && response.status() === status);
const log = (message) => console.log("PASS: " + message);

try {
  await page.goto(process.env.PAWCARE_UI_URL || "http://localhost:5173");
  await checkText(row("Milo"), /BOOKED/);
  assert.equal(await page.locator("tbody tr").count(), 9);
  log("Loaded 9 seed rows from MySQL");

  await page.getByRole("textbox", {name:"Tìm tên thú cưng"}).fill(" milo ");
  await Promise.all([waitFor("/api/stays?",200), page.getByRole("button",{name:"Lọc",exact:true}).click()]);
  await checkText(row("Milo"), /Milo/);
  assert.equal(await page.locator("tbody tr").count(),1);
  await page.getByRole("textbox", {name:"Tìm tên thú cưng"}).fill("");
  await page.getByLabel("Lọc trạng thái").selectOption("COMPLETED");
  await Promise.all([waitFor("/api/stays?",200),page.getByRole("button",{name:"Lọc",exact:true}).click()]);
  await checkText(row("Max"),/COMPLETED/);
  assert.equal(await page.locator("tbody tr").count(),1);
  await page.getByLabel("Lọc trạng thái").selectOption("");
  await Promise.all([waitFor("/api/stays?",200),page.getByRole("button",{name:"Lọc",exact:true}).click()]);
  await row("Milo").waitFor();
  log("Name filter with surrounding whitespace and status filter");

  await page.getByLabel("Tên thú cưng",{exact:true}).fill("UI Pet");
  await page.getByLabel("Tên chủ nuôi",{exact:true}).fill("UI Owner");
  await page.locator('select[name="kennelType"]').selectOption("LARGE");
  await page.getByLabel("Ngày nhận chuồng",{exact:true}).fill("2026-12-24");
  await page.getByLabel("Số đêm",{exact:true}).fill("2");
  await Promise.all([waitFor("/api/stays",201),page.getByRole("button",{name:"Đặt lịch"}).click()]);
  await checkText(row("UI Pet"),/500\.000/);
  log("Created LARGE 2 nights, 500.000 VND");

  await row("UI Pet").getByRole("button",{name:"Hủy",exact:true}).click();
  await Promise.all([waitFor("/cancel",200),page.getByRole("button",{name:"Xác nhận",exact:true}).click()]);
  await checkText(row("UI Pet"),/CANCELLED/);
  log("Cancelled and retained row");

  await row("Milo").getByRole("button",{name:"Đổi lịch",exact:true}).click();
  await page.getByLabel("Ngày nhận mới").fill("2026-12-27");
  await Promise.all([waitFor("/reschedule",200),page.getByRole("button",{name:"Xác nhận",exact:true}).click()]);
  await checkText(row("Milo"),/2026-12-27/);
  await checkText(page.getByRole("region",{name:"Lịch sử đổi lịch"}),/2026-12-25/);
  await page.reload();
  await checkText(row("Milo"),/2026-12-27/);
  await row("Milo").getByRole("button",{name:"Lịch sử",exact:true}).click();
  await checkText(page.getByRole("region",{name:"Lịch sử đổi lịch"}),/2026-12-27/);
  log("Rescheduled Milo, history and new date still present after reload");

  await row("Bong").getByRole("button",{name:"Đổi lịch",exact:true}).click();
  await page.getByLabel("Ngày nhận mới").fill("2026-12-29");
  await Promise.all([waitFor("/reschedule",200),page.getByRole("button",{name:"Xác nhận",exact:true}).click()]);
  await checkText(row("Bong"),/90\.000/);
  await row("Bong").getByRole("button",{name:"Hoàn tất",exact:true}).click();
  await page.getByLabel("Mã ưu đãi (tùy chọn)").fill("PAW10");
  await Promise.all([waitFor("/complete",200),page.getByRole("button",{name:"Xác nhận",exact:true}).click()]);
  await checkText(row("Bong"),/630\.000/);
  await checkText(row("Bong"),/COMPLETED/);
  log("Bong: fee 90.000, PAW10 discount 60.000, final amount 630.000");

  await page.getByLabel("Ngày báo cáo").fill("2026-12-29");
  await Promise.all([waitFor("/reports/daily",200),page.getByRole("button",{name:"Xem báo cáo"}).click()]);
  await checkText(page.getByLabel("Kết quả báo cáo"),/630\.000/);
  await checkText(page.getByLabel("Kết quả báo cáo"),/90\.000/);
  await checkText(page.getByLabel("Kết quả báo cáo"),/60\.000/);
  log("Dec 29 report displays fee, discount and collected revenue");
  await row("Bong").getByRole("button",{name:"Lịch sử",exact:true}).click();
  await checkText(page.getByRole("region",{name:"Lịch sử đổi lịch"}),/90\.000/);
  log("Completed stay retains reschedule history");
  if (process.env.PAWCARE_SCREENSHOT) await page.screenshot({path:process.env.PAWCARE_SCREENSHOT,fullPage:true});
  await page.getByLabel("Ngày báo cáo").fill("2026-12-26");
  await Promise.all([waitFor("/reports/daily",200),page.getByRole("button",{name:"Xem báo cáo"}).click()]);
  await checkText(page.getByLabel("Kết quả báo cáo"),/4\/4 đã dùng/);
  await checkText(page.getByLabel("Kết quả báo cáo"),/0\/4 đã dùng/);
  log("Dec 26 report displays SMALL 4/4, LARGE 0/4");

  await page.reload();
  await checkText(row("Bong"),/630\.000/);
  await checkText(row("UI Pet"),/CANCELLED/);
  log("Payment and cancellation persist after reload");
  assert.deepEqual(errors, []);
  log("No browser console errors or uncaught exceptions");
} finally {
  await browser.close();
}
