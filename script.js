// ==== KONFIGURASI ====
const SPREADSHEET_ID = "1_9cY6fJgRD1XK0oMok0LiD2Ce6NQ1hMNEALXhJeYxEk";
const SHEET_NAME = "Sheet1";
const API_URL = `https://opensheet.elk.sh/${SPREADSHEET_ID}/${SHEET_NAME}`;

// Auto refresh data setiap 5 menit (opsional)
const AUTO_REFRESH_MS = 5 * 60 * 1000;

// ==== ELEMEN ====
const bookGrid = document.getElementById("bookGrid");
const loadingEl = document.getElementById("loading");
const errorEl = document.getElementById("errorMsg");
const searchInput = document.getElementById("searchInput");
const filterStatus = document.getElementById("filterStatus");

let allBooks = [];

// ==== FORMAT HARGA KE RUPIAH ====
function formatRupiah(value) {
  const num = parseInt(String(value).replace(/[^0-9]/g, ""), 10);
  if (isNaN(num)) return value || "-";
  return "Rp " + num.toLocaleString("id-ID");
}

// ==== CEK STATUS STOK ====
function getStockInfo(stok) {
  const val = String(stok).toLowerCase().trim();
  if (val === "0" || val === "habis" || val === "kosong" || val === "") {
    return { label: "Habis", className: "habis" };
  }
  return { label: "Tersedia", className: "ada" };
}

// ==== RENDER KARTU BUKU ====
function renderBooks(books) {
  const resultCount = document.getElementById("resultCount");

  if (books.length === 0) {
    bookGrid.innerHTML = `<div class="empty">Tidak ada judul yang cocok dengan pencarianmu.</div>`;
    resultCount.textContent = "";
    return;
  }

  resultCount.textContent = `${books.length} judul`;

  bookGrid.innerHTML = books.map(book => {
    const judul = book.Judul || "Tanpa Judul";
    const penerbit = book.Penerbit || "-";
    const harga = formatRupiah(book.Harga);
    const stockInfo = getStockInfo(book.Stok);
    const cover = book.Cover || book.cover_url || "";

    const coverHtml = cover
      ? `<img src="${cover}" alt="${judul}" loading="lazy" onerror="this.parentElement.innerHTML='&#8220;'">`
      : "&#8220;";

    return `
      <div class="card">
        <div class="card-cover">${coverHtml}</div>
        <div class="card-body">
          <div class="card-title">${judul}</div>
          <div class="card-publisher">${penerbit}</div>
          <div class="card-footer">
            <span class="card-price">${harga}</span>
            <span class="status ${stockInfo.className}">${stockInfo.label}</span>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// ==== FILTER & SEARCH ====
function applyFilters() {
  const keyword = searchInput.value.toLowerCase().trim();
  const statusFilter = filterStatus.value;

  let filtered = allBooks.filter(book => {
    const judul = String(book.Judul || "").toLowerCase();
    const penerbit = String(book.Penerbit || "").toLowerCase();
    const matchKeyword = judul.includes(keyword) || penerbit.includes(keyword);

    if (!matchKeyword) return false;

    if (statusFilter === "all") return true;
    const stockInfo = getStockInfo(book.Stok);
    return statusFilter === "ada" ? stockInfo.className === "ada" : stockInfo.className === "habis";
  });

  renderBooks(filtered);
}

// ==== AMBIL DATA DARI GOOGLE SHEETS ====
async function fetchBooks() {
  try {
    loadingEl.style.display = "block";
    errorEl.style.display = "none";

    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Gagal mengambil data (status " + res.status + ")");

    const data = await res.json();
    allBooks = data;

    loadingEl.style.display = "none";
    applyFilters();
  } catch (err) {
    loadingEl.style.display = "none";
    errorEl.style.display = "block";
    errorEl.textContent = "Katalog tidak dapat dimuat: " + err.message + ". Pastikan spreadsheet sudah dipublish dan dibagikan.";
    console.error(err);
  }
}

// ==== EVENT LISTENERS ====
searchInput.addEventListener("input", applyFilters);
filterStatus.addEventListener("change", applyFilters);

// ==== INISIALISASI ====
fetchBooks();
setInterval(fetchBooks, AUTO_REFRESH_MS);