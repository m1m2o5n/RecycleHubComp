import { auth, db } from "./firebase.js";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { ref, set, get } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";




// رسائل الخطأ
const ERROR_MESSAGES = {
  NETWORK_ERROR: "حدث خطأ في الشبكة. يرجى المحاولة مرة أخرى.",
  INVALID_EMAIL: "البريد الإلكتروني غير صالح",
  WEAK_PASSWORD: "كلمة المرور ضعيفة جداً. يجب أن تحتوي على 6 أحرف على الأقل",
  EMAIL_IN_USE: "هذا البريد الإلكتروني مستخدم بالفعل",
  USER_NOT_FOUND: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  WRONG_PASSWORD: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  DEFAULT: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى."
};

// تحويل أخطاء Firebase إلى رسائل مفهومة
const getErrorMessage = (error) => {
  const errorCode = error.code;
  
  switch (errorCode) {
    case 'auth/network-request-failed':
      return ERROR_MESSAGES.NETWORK_ERROR;
    case 'auth/invalid-email':
      return ERROR_MESSAGES.INVALID_EMAIL;
    case 'auth/weak-password':
      return ERROR_MESSAGES.WEAK_PASSWORD;
    case 'auth/email-already-in-use':
      return ERROR_MESSAGES.EMAIL_IN_USE;
    case 'auth/user-not-found':
      return ERROR_MESSAGES.USER_NOT_FOUND;
    case 'auth/wrong-password':
      return ERROR_MESSAGES.WRONG_PASSWORD;
    default:
      return ERROR_MESSAGES.DEFAULT;
  }
};

// التحقق من بيانات التسجيل
const validateSignUpData = (name, email, password, role) => {
  if (!name || name.trim().length < 2) {
    throw new Error("الاسم يجب أن يحتوي على حرفين على الأقل");
  }
  
  if (!email || !email.includes('@')) {
    throw new Error("البريد الإلكتروني غير صالح");
  }
  
  if (!password || password.length < 6) {
    throw new Error("كلمة المرور يجب أن تحتوي على 6 أحرف على الأقل");
  }
  
  if (!role || !['seller', 'buyer'].includes(role)) {
    throw new Error("نوع الحساب غير صالح");
  }
};

// التحقق من بيانات الدخول
const validateSignInData = (email, password) => {
  if (!email || !password) {
    throw new Error("البريد الإلكتروني وكلمة المرور مطلوبان");
  }
  
  if (!email.includes('@')) {
    throw new Error("صيغة البريد الإلكتروني غير صحيحة");
  }
};

// إرسال رسالة للصفحة الرئيسية
const sendMessageToParent = (message) => {
  if (window.parent !== window) {
    window.parent.postMessage(message, '*');
  } else {
    // إذا كنا في الصفحة الرئيسية نفسها، نطلق event مخصص
    window.dispatchEvent(new CustomEvent('AUTH_STATE_CHANGE', { detail: message }));
  }
};

// تسجيل حساب جديد
export async function signUp(name, email, password, role) {
  try {
    // التحقق من البيانات
    validateSignUpData(name, email, password, role);

    // إنشاء حساب المستخدم
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // تحديث الملف الشخصي
    await updateProfile(user, {
      displayName: name
    });

    // بيانات المستخدم للحفظ في قاعدة البيانات
    const userData = {
      uid: user.uid,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      role,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
      isActive: true
    };

    // حفظ البيانات في قاعدة البيانات
    await set(ref(db, "users/" + user.uid), userData);

    console.log("تم إنشاء الحساب بنجاح:", user.uid);
    
    // حفظ في sessionStorage
    sessionStorage.setItem('userName', name);
    sessionStorage.setItem('userRole', role);
    sessionStorage.setItem('userUID', user.uid);
    
    // إرسال رسالة نجاح
    sendMessageToParent({
      type: 'AUTH_SUCCESS',
      userName: name,
      role: role,
      uid: user.uid
    });
    
    return user;

  } catch (error) {
    console.error("خطأ في التسجيل:", error);
    throw new Error(getErrorMessage(error));
  }
}

// تسجيل دخول
export async function signIn(email, password) {
  try {
    // التحقق من البيانات
    validateSignInData(email, password);

    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // تحديث وقت آخر دخول
    await set(ref(db, "users/" + user.uid + "/lastLoginAt"), serverTimestamp());

    // جلب بيانات المستخدم
    const userProfile = await getUserProfile(user.uid);
    const userName = userProfile?.name || user.displayName || "مستخدم";
    const userRole = userProfile?.role || "buyer";
    
    // حفظ في sessionStorage
    sessionStorage.setItem('userName', userName);
    sessionStorage.setItem('userRole', userRole);
    sessionStorage.setItem('userUID', user.uid);
    
    console.log("تم تسجيل الدخول بنجاح:", user.uid);
    
    // إرسال رسالة نجاح
    sendMessageToParent({
      type: 'AUTH_SUCCESS',
      userName: userName,
      role: userRole,
      uid: user.uid
    });
    
    return user;

  } catch (error) {
    console.error("خطأ في تسجيل الدخول:", error);
    throw new Error(getErrorMessage(error));
  }
}

// تسجيل خروج
export async function logOut() {
  try {
    // مسح sessionStorage
    sessionStorage.removeItem('userName');
    sessionStorage.removeItem('userRole');
    sessionStorage.removeItem('userUID');
    
    await signOut(auth);
    console.log("تم تسجيل الخروج بنجاح");
    
    // إرسال رسالة تسجيل خروج
    sendMessageToParent({
      type: 'AUTH_LOGOUT'
    });
    
  } catch (error) {
    console.error("خطأ في تسجيل الخروج:", error);
    throw new Error("حدث خطأ أثناء تسجيل الخروج. يرجى المحاولة مرة أخرى.");
  }
}

// الحصول على دور المستخدم
export async function getUserRole(uid) {
  try {
    if (!uid) {
      throw new Error("معرف المستخدم مطلوب");
    }

    const snapshot = await get(ref(db, "users/" + uid));
    
    if (!snapshot.exists()) {
      throw new Error("لم يتم العثور على بيانات المستخدم");
    }

    const userData = snapshot.val();
    return userData.role || 'buyer';

  } catch (error) {
    console.error("خطأ في جلب دور المستخدم:", error);
    throw new Error("حدث خطأ في جلب بيانات المستخدم");
  }
}

// الحصول على بيانات المستخدم الكاملة
export async function getUserProfile(uid) {
  try {
    if (!uid) {
      return null;
    }

    const snapshot = await get(ref(db, "users/" + uid));
    return snapshot.exists() ? snapshot.val() : null;

  } catch (error) {
    console.error("خطأ في جلب بيانات المستخدم:", error);
    return null;
  }
}

// مراقبة حالة المستخدم
export function observeAuth(callback) {
  return onAuthStateChanged(auth, async (user) => {
    try {
      if (user) {
        const userProfile = await getUserProfile(user.uid);
        const authState = { 
          logged: true, 
          user: {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName
          }, 
          profile: userProfile 
        };
        
        // حفظ في sessionStorage للمزامنة
        if (userProfile) {
          sessionStorage.setItem('userName', userProfile.name);
          sessionStorage.setItem('userRole', userProfile.role);
          sessionStorage.setItem('userUID', user.uid);
        }
        
        callback(authState);
      } else {
        // مسح sessionStorage عند تسجيل الخروج
        sessionStorage.removeItem('userName');
        sessionStorage.removeItem('userRole');
        sessionStorage.removeItem('userUID');
        callback({ logged: false });
      }
    } catch (error) {
      console.error("خطأ في مراقبة المصادقة:", error);
      callback({ logged: false, error: error.message });
    }
  });
}

// الحصول على حالة المستخدم من sessionStorage (للاستخدام الفوري)
export function getCurrentAuthState() {
  const userName = sessionStorage.getItem('userName');
  const userRole = sessionStorage.getItem('userRole');
  const userUID = sessionStorage.getItem('userUID');
  
  if (userName && userRole && userUID) {
    return {
      logged: true,
      user: {
        uid: userUID,
        displayName: userName
      },
      profile: {
        name: userName,
        role: userRole
      }
    };
  }
  
  return { logged: false };
}

// الحصول على المستخدم الحالي
export function getCurrentUser() {
  return auth.currentUser;
}

// التحقق مما إذا كان المستخدم مسجلاً
export function isUserLoggedIn() {
  return !!auth.currentUser;
}

// تصدير جميع الدوال المطلوبة
export default {
  signUp,
  signIn,
  logOut,
  getUserRole,
  getUserProfile,
  observeAuth,
  getCurrentAuthState,
  getCurrentUser,
  isUserLoggedIn
};

// كود خاص بصفحة التسجيل (للاستخدام في auth.html)
if (typeof document !== 'undefined' && window.location.pathname.includes('auth.html')) {
  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('authForm');
    let currentTab = 'login';

    // التبديل بين التبويبات
    document.querySelectorAll('.tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentTab = tab.dataset.tab;
        updateFormUI();
      };
    });

    // تحديث واجهة النموذج
    const updateFormUI = () => {
      const nameField = document.getElementById('fieldName');
      const roleBox = document.getElementById('roleBox');
      const formTitle = document.getElementById('formTitle');
      const submitText = document.getElementById('submitText');

      if (nameField && roleBox && formTitle && submitText) {
        const isSignUp = currentTab === 'signup';
        
        nameField.classList.toggle('hidden', !isSignUp);
        roleBox.classList.toggle('hidden', !isSignUp);

        if (isSignUp) {
          formTitle.textContent = 'إنشاء حساب';
          submitText.textContent = 'إنشاء حساب';
        } else {
          formTitle.textContent = 'تسجيل الدخول';
          submitText.textContent = 'تسجيل الدخول';
        }
      }
    };

    // معالجة نموذج التسجيل
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('authName')?.value || '';
        const email = document.getElementById('authEmail')?.value || '';
        const pass = document.getElementById('authPassword')?.value || '';
        const role = document.getElementById('authRole')?.value || 'buyer';

        const submitBtn = form.querySelector('.submit-btn');
        const submitText = document.getElementById('submitText');
        const spinner = form.querySelector('.spinner');

        try {
          // إظهار حالة التحميل
          if (submitBtn && submitText && spinner) {
            submitBtn.disabled = true;
            submitText.classList.add('hidden');
            spinner.classList.remove('hidden');
          }

          if (currentTab === 'signup') {
            await signUp(name, email, pass, role);
          } else {
            await signIn(email, pass);
          }

          // إظهار رسالة نجاح
          alert('تمت العملية بنجاح! سيتم توجيهك الآن...');
          
          // إغلاق النافذة بعد وقت قصير
          setTimeout(() => {
            if (window.parent !== window) {
              window.parent.postMessage({ type: 'CLOSE_AUTH_MODAL' }, '*');
            }
          }, 1000);

        } catch (err) {
          console.error('خطأ:', err);
          alert('خطأ: ' + err.message);
        } finally {
          // إعادة تعيين حالة الزر
          if (submitBtn && submitText && spinner) {
            submitBtn.disabled = false;
            submitText.classList.remove('hidden');
            spinner.classList.add('hidden');
          }
        }
      });
    }

    // تهيئة الواجهة
    updateFormUI();
  });
}