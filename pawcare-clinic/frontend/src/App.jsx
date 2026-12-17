import { useEffect, useState } from "react";

const INITIAL_FORM = {
  petName: "", ownerName: "", kennelType: "SMALL", checkInDate: "2026-12-24", nights: 2,
};
const money = (value) => value == null ? "—" : new Intl.NumberFormat("vi-VN").format(value) + " ₫";

async function api(path, options = {}) {
  const response = await fetch("/api" + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = response.headers.get("content-type")?.includes("application/json") ? await response.json() : null;
  if (!response.ok || data === null) throw new Error(data?.error || `Yêu cầu thất bại (HTTP ${response.status}).`);
  return data;
}

const post = (path, data) => api(path, {
  method: "POST", ...(data === undefined ? {} : { body: JSON.stringify(data) }),
});

function Capacity({ label, value }) {
  return <div className="capacity">
    <div className="capacity-title"><strong>{label}</strong><span>{value.used}/{value.total} đã dùng</span></div>
    <div className="capacity-track"><div style={{ width: `${value.used / value.total * 100}%` }} /></div>
    <small>{value.available} chỗ còn trống</small>
  </div>;
}

export default function App() {
  const [today, setToday] = useState("");
  const [stays, setStays] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [statusFilter, setStatusFilter] = useState("");
  const [petNameFilter, setPetNameFilter] = useState("");
  const [activeFilters, setActiveFilters] = useState({});
  const [reportDate, setReportDate] = useState("2026-12-26");
  const [report, setReport] = useState(null);
  const [banner, setBanner] = useState(null);
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState(null);
  const [newDate, setNewDate] = useState("");
  const [loyaltyCode, setLoyaltyCode] = useState("");
  const [history, setHistory] = useState(null);

  function loadStays(filters = activeFilters) {
    return api("/stays?" + new URLSearchParams(filters)).then(setStays);
  }

  useEffect(() => {
    api("/health").then((data) => {
      setToday(data.today);
      setForm((previous) => ({ ...previous, checkInDate: previous.checkInDate < data.today ? data.today : previous.checkInDate }));
    }).catch((error) => setBanner({ type: "err", text: error.message }));
    loadStays({}).catch((error) => setBanner({ type: "err", text: error.message }));
  }, []);

  async function run(operation) {
    setBusy(true);
    setBanner(null);
    try { await operation(); }
    catch (error) { setBanner({ type: "err", text: error.message }); }
    finally { setBusy(false); }
  }

  function changeForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function refresh() {
    await loadStays();
    if (report) setReport(await api("/reports/daily?date=" + encodeURIComponent(report.date)));
  }

  function create(event) {
    event.preventDefault();
    run(async () => {
      const stay = await post("/stays", { ...form, nights: Number(form.nights) });
      setForm((previous) => ({ ...previous, petName: "", ownerName: "" }));
      setBanner({ type: "ok", text: `Đã tạo đơn #${stay.id} · ${money(stay.totalPrice)}` });
      await refresh();
    });
  }

  function filter(event) {
    event.preventDefault();
    const filters = {};
    if (petNameFilter) filters.petName = petNameFilter;
    if (statusFilter) filters.status = statusFilter;
    run(async () => {
      await loadStays(filters);
      setActiveFilters(filters);
    });
  }

  function openAction(type, stay) {
    setAction({ type, stay });
    setNewDate(stay.checkInDate);
    setLoyaltyCode("");
    setHistory(null);
    setBanner(null);
  }

  function submitAction(event) {
    event.preventDefault();
    const { type, stay } = action;
    run(async () => {
      const path = `/stays/${stay.id}/${type}`;
      let message;
      if (type === "reschedule") {
        const result = await post(path, { newDate });
        message = `Đã đổi lịch #${stay.id}. Phí lần này ${money(result.fee)}.`;
        setHistory({ stay: result.stay, entries: result.history });
      } else if (type === "complete") {
        const result = await post(path, { loyaltyCode });
        message = `Đã hoàn tất #${stay.id}. Giảm ${money(result.discount)}, thực thu ${money(result.finalAmount)}.`;
      } else {
        await post(path);
        message = `Đã hủy đơn #${stay.id}.`;
      }
      setAction(null);
      setBanner({ type: "ok", text: message });
      await refresh();
    });
  }

  function showHistory(stay) {
    run(async () => {
      const entries = await api(`/stays/${stay.id}/history`);
      setHistory({ stay, entries });
      setAction(null);
    });
  }

  return (
    <main>
      <header className="header">
        <div><div className="brand">PAWCARE <span>CLINIC</span></div><h1>Quản lý lưu trú thú cưng</h1></div>
        <div className="meta"><span className="dot" /> Ngày hệ thống <strong>{today || "Đang tải…"}</strong></div>
      </header>
      {banner && <div role={banner.type === "err" ? "alert" : "status"} className={`banner ${banner.type}`}>{banner.text}</div>}

      <section className="card">
        <h2>Tạo đơn lưu trú mới</h2>
        <form className="form-grid" onSubmit={create}>
          <label>Tên thú cưng<input name="petName" placeholder="Ví dụ Milo" value={form.petName} onChange={changeForm} maxLength={100} required /></label>
          <label>Tên chủ nuôi<input name="ownerName" placeholder="Họ và tên" value={form.ownerName} onChange={changeForm} maxLength={100} required /></label>
          <label>Loại chuồng<select name="kennelType" value={form.kennelType} onChange={changeForm}>
            <option value="SMALL">SMALL · 200.000 ₫/đêm</option>
            <option value="LARGE">LARGE · 250.000 ₫/đêm</option>
          </select></label>
          <label>Ngày nhận chuồng<input name="checkInDate" type="date" value={form.checkInDate} min={today || undefined} onChange={changeForm} required /></label>
          <label>Số đêm<input name="nights" type="number" min="1" max="30" step="1" value={form.nights} onChange={changeForm} required /></label>
          <div className="create-footer"><span>Dự kiến <strong>{money(Number(form.nights) * (form.kennelType === "SMALL" ? 200000 : 250000))}</strong></span><button disabled={busy} type="submit">Đặt lịch</button></div>
        </form>
      </section>

      <section className="card">
        <div className="section-title"><h2>Danh sách đơn lưu trú</h2><span className="meta">{stays.length} đơn</span></div>
        <form className="filter-row" onSubmit={filter}>
          <input aria-label="Tìm tên thú cưng" placeholder="Tìm theo tên thú cưng…" value={petNameFilter} onChange={(event) => setPetNameFilter(event.target.value)} />
          <select aria-label="Lọc trạng thái" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">Tất cả trạng thái</option><option>BOOKED</option><option>CANCELLED</option><option>COMPLETED</option>
          </select>
          <button type="submit" disabled={busy}>Lọc</button>
        </form>
        <div className="table-scroll"><table>
          <thead><tr><th>ID</th><th>Thú cưng / Chủ nuôi</th><th>Chuồng</th><th>Ngày nhận</th><th>Đêm</th><th>Giá gốc</th><th>Phí đổi / Lần</th><th>Giảm / Thực thu</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>
            {stays.length === 0 && <tr><td className="empty" colSpan="10">Không có đơn lưu trú phù hợp.</td></tr>}
            {stays.map((stay) => <tr key={stay.id}>
              <td>#{stay.id}</td><td><strong>{stay.petName}</strong><small>{stay.ownerName}</small></td>
              <td>{stay.kennelType}</td><td>{stay.checkInDate}</td><td>{stay.nights}</td><td>{money(stay.totalPrice)}</td>
              <td>{money(stay.totalFee)}<small>{stay.rescheduleCount}/2 lần</small></td>
              <td>{money(stay.discount)}<small>{money(stay.finalAmount)}</small></td>
              <td><span className={`tag ${stay.status.toLowerCase()}`}>{stay.status}</span></td>
              <td><div className="actions">
                {stay.status === "BOOKED" && <>
                  <button className="secondary" disabled={busy} onClick={() => openAction("reschedule", stay)}>Đổi lịch</button>
                  <button className="secondary" disabled={busy} onClick={() => openAction("complete", stay)}>Hoàn tất</button>
                  <button className="danger" disabled={busy} onClick={() => openAction("cancel", stay)}>Hủy</button>
                </>}
                <button className="secondary" disabled={busy} onClick={() => showHistory(stay)}>Lịch sử</button>
              </div></td>
            </tr>)}
          </tbody>
        </table></div>
      </section>

      {action && <section className="card action-card" aria-label="Thao tác đơn">
        <h2>{({ reschedule: "Đổi lịch", complete: "Hoàn tất & thanh toán", cancel: "Hủy đơn" })[action.type]} #{action.stay.id} · {action.stay.petName}</h2>
        <form onSubmit={submitAction} className="filter-row action-form">
          {action.type === "reschedule" && <label>Ngày nhận mới<input aria-label="Ngày nhận mới" type="date" min={today || undefined} value={newDate} onChange={(event) => setNewDate(event.target.value)} required /></label>}
          {action.type === "complete" && <label>Mã ưu đãi (tùy chọn)<input placeholder="PAW10" value={loyaltyCode} onChange={(event) => setLoyaltyCode(event.target.value)} /></label>}
          {action.type === "cancel" && <p>Xác nhận hủy đơn đặt lịch này?</p>}
          <button disabled={busy} type="submit">Xác nhận</button><button type="button" className="secondary" onClick={() => setAction(null)}>Đóng</button>
        </form>
      </section>}

      {history && <section className="card" aria-label="Lịch sử đổi lịch">
        <div className="section-title"><h2>Lịch sử đổi lịch #{history.stay.id} · {history.stay.petName}</h2><button className="secondary" onClick={() => setHistory(null)}>Đóng</button></div>
        {history.entries.length === 0 ? <p className="meta">Chưa có lần đổi lịch nào.</p> : <div className="table-scroll"><table>
          <thead><tr><th>Lần</th><th>Ngày cũ</th><th>Ngày mới</th><th>Báo trước</th><th>Phí</th><th>Ngày thực hiện</th></tr></thead>
          <tbody>{history.entries.map((entry) => <tr key={entry.id}><td>{entry.sequenceNumber}</td><td>{entry.oldDate}</td><td>{entry.newDate}</td><td>{entry.daysBefore} ngày</td><td>{money(entry.fee)}</td><td>{entry.changedOn}</td></tr>)}</tbody>
        </table></div>}
      </section>}

      <section className="card">
        <h2>Báo cáo công suất và doanh thu theo ngày</h2>
        <form className="filter-row" onSubmit={(event) => {
          event.preventDefault();
          run(async () => setReport(await api("/reports/daily?date=" + encodeURIComponent(reportDate))));
        }}>
          <input aria-label="Ngày báo cáo" type="date" value={reportDate} onChange={(event) => setReportDate(event.target.value)} required />
          <button disabled={busy} type="submit">Xem báo cáo</button>
        </form>
        {report && <div aria-label="Kết quả báo cáo">
          <p className="meta">Ngày báo cáo <strong>{report.date}</strong></p>
          <div className="capacity-grid"><Capacity label="SMALL" value={report.small} /><Capacity label="LARGE" value={report.large} /></div>
          <div className="revenue-grid">
            {[
              ["Đơn hoàn tất", report.completedCount],
              ["Doanh thu gốc", money(report.totalPrice)],
              ["Tổng phí đổi lịch", money(report.totalFee)],
              ["Tổng giảm giá", money(report.discount)],
              ["Doanh thu thực thu", money(report.finalAmount)],
            ].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}
          </div>
        </div>}
      </section>
    </main>
  );
}
