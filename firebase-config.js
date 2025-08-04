// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyB1rYwzLRPxFeZyHFOE1EFZ8xGyrYFQtFU", // ✅ Replace with your actual config
  authDomain: "project-management-tool-49aab.firebaseapp.com",
  projectId: "project-management-tool-49aab",
  storageBucket: "project-management-tool-49aab.firebasestorage.app",
  messagingSenderId: "366347445332",
  appId: "1:366347445332:web:69e347ca764f498086b9c1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export { auth, provider };
