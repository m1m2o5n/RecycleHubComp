// ...existing code...
import { db } from "./firebase.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

document.addEventListener("DOMContentLoaded", () => {
  const list = document.getElementById("scrapForm");
  if (!list) {
    console.error('Element with id "scrapForm" not found in the DOM.');
    return;
  }

  function escapeHtml(str = "") {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function focusHashItem() {
    const hash = decodeURIComponent(location.hash || "").replace(/^#/, "");
    if (!hash) return;
    const items = list.querySelectorAll("[data-id]");
    let el = null;
    items.forEach((it) => { if (it.dataset && it.dataset.id === hash) el = it; });
    if (!el) return;
    try { el.scrollIntoView({ behavior: "smooth", block: "center" }); } catch { el.scrollIntoView(); }
    el.classList.add("new-item-highlight");
    setTimeout(() => el.classList.remove("new-item-highlight"), 3000);
    history.replaceState(null, "", location.pathname + location.search);
  }

  onValue(ref(db, "store"), (snapshot) => {
    list.innerHTML = "";
    const data = snapshot.val();
    if (!data) {
      list.innerHTML = '<p>لا توجد عناصر حالياً.</p>';
      return;
    }

    const entries = Object.entries(data).sort((a, b) => {
      const at = a[1]?.createdAt ?? 0;
      const bt = b[1]?.createdAt ?? 0;
      return bt - at;
    });

    entries.forEach(([id, item]) => {
      const image = escapeHtml(item?.image || "");
      const title = escapeHtml(item?.title || "");
      const desc = escapeHtml(item?.desc || "");
      const price = escapeHtml(String(item?.price ?? ""));
      const contact = escapeHtml(item?.contact || "");
      const qty = escapeHtml(String(item?.qty ?? ""));

      const card = document.createElement("div");
      card.className = "card";
      card.dataset.id = id;

      if (image) {
        const img = document.createElement("img");
        img.src = image;
        img.alt = title;
        card.appendChild(img);
      }

      const h3 = document.createElement("h3");
      h3.textContent = title;
      card.appendChild(h3);

      if (desc) {
        const pDesc = document.createElement("p");
        pDesc.textContent = desc;
        card.appendChild(pDesc);
      }

      const pPrice = document.createElement("p");
      pPrice.innerHTML = `<strong>السعر:</strong> ${price} جنيه`;
      card.appendChild(pPrice);

      const pQty = document.createElement("p");
      pQty.innerHTML = `<strong>الكمية:</strong> ${qty}`;
      card.appendChild(pQty);

      if (contact) {
        const pContact = document.createElement("p");
        pContact.innerHTML = `<strong>تواصل:</strong> ${contact}`;
        card.appendChild(pContact);
      }

      list.appendChild(card);
    });

    focusHashItem();
  }, (err) => {
    console.error("Realtime DB error:", err);
  });
});
// ...existing code...