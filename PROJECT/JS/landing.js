// /JS/landing.js
import { db } from "./firebase.js";
import { ref, onValue, remove } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

document.addEventListener("DOMContentLoaded", () => {
  const cardsWrapper = document.getElementById("cardsWrapper");
  if (!cardsWrapper) return;

  const storeRef = ref(db, "store");

  // يستمع لتغيرات قاعدة البيانات ويحدث الواجهة فورًا
  onValue(storeRef, (snapshot) => {
    cardsWrapper.innerHTML = "";

    snapshot.forEach((childSnap) => {
      const id = childSnap.key;
      const data = childSnap.val();

      const card = document.createElement("div");
      card.className = "card";
      card.dataset.id = id;

      card.innerHTML = `
        <h3>${escapeHtml(data.title)}</h3>
        <p>${escapeHtml(data.desc)}</p>
        <p><strong>السعر:</strong> ${data.price} جنيه</p>
        <p><strong>الكمية:</strong> ${data.qty}</p>
        <p><strong>التواصل:</strong> ${escapeHtml(data.contact)}</p>
        <div class="actions">
          <button class="btn delete">حذف</button>
        </div>
      `;

      // زر حذف (اختباري) — سيحذف من كل المستخدمين (لأن القاعدة لا تتضمن صلاحيات هنا)
      const delBtn = card.querySelector(".delete");
      delBtn.addEventListener("click", async () => {
        if (!confirm("هل تريد حذف هذا الإعلان؟")) return;
        try {
          await remove(ref(db, `store/${id}`));
        } catch (err) {
          console.error("delete error:", err);
          alert("حدث خطأ أثناء الحذف");
        }
      });

      cardsWrapper.prepend(card);
    });
  });

  // تصميم بسيط لمنع XSS
  function escapeHtml(str = "") {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
});
