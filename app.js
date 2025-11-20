// app.js - lógica de la app (mensajería)
import { auth, db } from './firebase.js';
import { signInAnonymously, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { ref, push, onChildAdded, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";

const messagesEl = document.getElementById('messages');
const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const displayNameInput = document.getElementById('displayName');
const saveNameBtn = document.getElementById('saveName');
const uidDisplay = document.getElementById('uidDisplay');
const signOutBtn = document.getElementById('signOutBtn');

let localName = localStorage.getItem('snapshare_name') || '';

if(localName) displayNameInput.value = localName;

// Inicia sesión anónima automáticamente
signInAnonymously(auth).catch(err => {
  console.error("Error auth:", err);
  alert('No se pudo conectar a Firebase: ' + err.message);
});

// Escucha cambios de autenticación
onAuthStateChanged(auth, user => {
  if(user){
    uidDisplay.textContent = `UID: ${user.uid}`;
  } else {
    uidDisplay.textContent = 'No conectado';
  }
});

// Guardar nombre localmente
saveNameBtn.addEventListener('click', () => {
  const name = displayNameInput.value.trim();
  if(!name){ alert('Ingresa un nombre'); return; }
  localStorage.setItem('snapshare_name', name);
  localName = name;
  alert('Nombre guardado: ' + name);
});

// Cerrar sesión
signOutBtn.addEventListener('click', async () => {
  try {
    await signOut(auth);
    alert('Cerraste sesión. Se iniciará nuevamente la sesión anónima automáticamente.');
    // Firebase intentará iniciar de nuevo por onAuthStateChanged y signInAnonymously en reload si quieres.
    location.reload();
  } catch(e){
    console.error(e);
    alert('Error al cerrar sesión.');
  }
});

// Referencia a mensajes en Realtime DB
const messagesRef = ref(db, 'messages');

// Mostrar mensajes nuevos en tiempo real
onChildAdded(messagesRef, (snapshot) => {
  const m = snapshot.val();
  const id = snapshot.key;
  appendMessage(id, m);
  // auto scroll
  messagesEl.scrollTop = messagesEl.scrollHeight;
});

// Enviar mensaje
messageForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if(!text) return;
  const name = localStorage.getItem('snapshare_name') || 'Anon';
  const user = auth.currentUser;
  const payload = {
    uid: user ? user.uid : 'unknown',
    name,
    text,
    ts: Date.now()
  };
  try {
    await push(messagesRef, payload);
    messageInput.value = '';
  } catch(err){
    console.error(err);
    alert('Error enviando el mensaje.');
  }
});

function appendMessage(id, m){
  const div = document.createElement('div');
  div.className = 'message';
  const myUid = auth.currentUser ? auth.currentUser.uid : null;
  if(m.uid && myUid && m.uid === myUid) div.classList.add('own');

  const meta = document.createElement('div');
  meta.className = 'meta';
  const time = new Date(m.ts || Date.now());
  meta.textContent = `${m.name} • ${time.toLocaleString()}`;

  const body = document.createElement('div');
  body.className = 'body';
  body.textContent = m.text;

  div.appendChild(meta);
  div.appendChild(body);

  messagesEl.appendChild(div);
}
