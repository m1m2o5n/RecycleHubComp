import { 
  logOut, 
  signUp, 
  signIn 
} from "./auth.js";
import { db } from "./firebase.js";
import { ref, onValue, get } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";


document.addEventListener("DOMContentLoaded", () => {
  const latestWrapper = document.getElementById("latestWrapper");
  const btnAuth = document.getElementById("btnAuth");
  const authModal = document.getElementById("authModal");
  const closeAuth = document.getElementById("closeAuth");
  const authForm = document.getElementById("authForm");
  const tabs = [...document.querySelectorAll(".tab")];
  const fieldName = document.getElementById("fieldName");
  const roleSelect = document.getElementById("roleSelect");
  const authName = document.getElementById("authName");
  const authEmail = document.getElementById("authEmail");
  const authPassword = document.getElementById("authPassword");
  const submitAuth = document.getElementById("submitAuth");
  const userMenu = document.getElementById("userMenu");
  const userName = document.getElementById("userName");
  const btnLogout = document.getElementById("btnLogout");
  const sellNowBtn = document.getElementById("sellNowBtn");
  const ctaSell = document.getElementById("ctaSell");
  const navUserEl = document.getElementById("userArea");

  // تبويب login/signup
  let currentTab = "login";
  tabs.forEach(t => {
    t.addEventListener("click", () => {
      tabs.forEach(x => x.classList.remove("active"));
      t.classList.add("active");
      currentTab = t.dataset.tab;
      if (currentTab === "signup") {
        fieldName.classList.remove("hidden");
        roleSelect.classList.remove("hidden");
      } else {
        fieldName.classList.add("hidden");
        roleSelect.classList.add("hidden");
      }
    });
  });

  btnAuth.addEventListener("click", () => authModal.classList.remove("hidden"));
  closeAuth.addEventListener("click", () => authModal.classList.add("hidden"));

  // تسجيل الدخول / إنشاء حساب
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    submitAuth.disabled = true;
    submitAuth.textContent = "جارٍ...";

    const name = authName.value.trim();
    const email = authEmail.value.trim();
    const password = authPassword.value.trim();
    const role = document.getElementById("authRole")?.value || "buyer";

    try {
      if (currentTab === "signup") {
        await signUp(name, email, password, role);
        alert("تم إنشاء الحساب وتسجيل الدخول");
      } else {
        await signIn(email, password);
        alert("تم تسجيل الدخول");
      }
      authModal.classList.add("hidden");
      authForm.reset();
    } catch (err) {
      console.error(err);
      alert("حدث خطأ: " + (err.message || err));
    } finally {
      submitAuth.disabled = false;
      submitAuth.textContent = "تنفيذ";
    }
  });

  // زر تسجيل الخروج
  btnLogout.addEventListener("click", async () => {
    await logOut();
  });

  // مراقبة حالة المستخدم وتحديث Navbar + عرض بائع/مشتري

  // مراقبة المنتجات في الوقت الحقيقي
  const storeRef = ref(db, "store");
  onValue(storeRef, (snapshot) => {
    latestWrapper.innerHTML = "";
    snapshot.forEach(child => {
      const id = child.key;
      const data = child.val();
      const card = document.createElement("div");
      card.className = "card";
      card.dataset.id = id;
      card.innerHTML = `
        <div class="card-top"><h3>${escapeHtml(data.title)}</h3></div>
        <p>${escapeHtml(data.desc)}</p>
        <p><strong>السعر:</strong> ${data.price} جنيه</p>
        <p><strong>التواصل:</strong> ${escapeHtml(data.contact || "-")}</p>
        <div class="actions"><a class="btn view" href="./landing.html#${id}">تفاصيل</a></div>
      `;
      latestWrapper.prepend(card);
    });
  });

  // حماية XSS
  function escapeHtml(str = "") {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const userNameBox = document.getElementById("userName");

  const name = sessionStorage.getItem("userName");

  if (name) {
    userNameBox.textContent = name;  // يظهر بدل تسجيل الدخول
  }
});
