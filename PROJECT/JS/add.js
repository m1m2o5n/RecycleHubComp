// /JS/add.js
import { db } from "./firebase.js";
import { ref, push } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

document.addEventListener("DOMContentLoaded", () => {
  const scrapForm = document.getElementById("addForm");
  const titleEl = document.getElementById("title");
  const descEl = document.getElementById("description");
  const priceEl = document.getElementById("price");
  const qtyEl = document.getElementById("quantity");
  const contactEl = document.getElementById("contact");
  const saveBtn = document.getElementById("saveBtn");
  const cardsWrapper = document.getElementById("cardsWrapper");

  if (!scrapForm) return console.error("addForm not found");

  function createCardHtml(data) {
    return `
      <h3>${escapeHtml(data.title)}</h3>
      <p>${escapeHtml(data.desc)}</p>
      <p><strong>السعر:</strong> ${data.price} جنيه</p>
      <p><strong>الكمية:</strong> ${data.qty}</p>
      <p><strong>التواصل:</strong> ${escapeHtml(data.contact)}</p>
    `;
  }

  // بسيطة لمنع XSS عند عرض نص من المستخدم
  function escapeHtml(str = "") {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  scrapForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = titleEl.value.trim();
    const desc = descEl.value.trim();
    const price = priceEl.value.trim();
    const qty = qtyEl.value.trim();
    const contact = contactEl.value.trim();

    if (!title || !desc || price === "" || qty === "" || !contact) {
      alert("من فضلك املأ كل الحقول");
      return;
    }

    const data = {
      title,
      desc,
      price: Number(price),
      qty: Number(qty),
      contact,
      createdAt: Date.now()
    };

    saveBtn.disabled = true;
    saveBtn.textContent = "جاري النشر...";

 // داخل scrapForm.addEventListener("submit", async (e) => { ... })

try {
    const newRef = await push(ref(db, "store"), data);
    const id = newRef.key;

    // بدل عرض الكارت، هنعمل redirect لصفحة landing.html
    // ونقدر نرسل الـ id في hash لو عايز تركز على الإعلان الجديد
    window.location.href = `./landing.html#${encodeURIComponent(id)}`;

} catch (err) {
    console.error("upload error:", err);
    alert("حدث خطأ أثناء النشر");
}
  });
});
