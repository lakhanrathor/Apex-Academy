import { initializeApp } from 'firebase/app';
import { getAuth, PhoneAuthProvider, RecaptchaVerifier, signInWithCredential } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBoJhrQNymag3X913V3cWuPn1AeQg_DqNA",
  authDomain: "apex-career-academy-sohaya.firebaseapp.com",
  projectId: "apex-career-academy-sohaya",
  storageBucket: "apex-career-academy-sohaya.appspot.com",
  messagingSenderId: "797677253387",
  appId: "1:797677253387:web:024ae8a1a090fc8369280e",
  measurementId: "G-34Y3YFQKQZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

export { PhoneAuthProvider, RecaptchaVerifier, signInWithCredential };
export default app;