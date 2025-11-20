import { auth, db, storage } from './firebase.js';
import { signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { ref, push, onChildAdded, update, remove } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";
import { uploadBytes, getDownloadURL, ref as sRef } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-storage.js";

const messagesEl = document.getElementById('messages');
const messageInput = document.getElementById('messageInput');
const messageForm = document.getElementById('messageForm');
const mediaInput = document.getElementById('mediaInput');

const displayNameInput = document.getElementById('displayName');
const profilePicInput = document.getElementById('profilePic');
const saveProfileBtn = document.getElementById('saveProfileBtn');

let localName = localStorage.getItem('snapshare_name') || 'Anon';
let localPic = localStorage.getItem('snapshare_pic') || "";

// Autenticación anónima
signInAnonymously(auth);

// Guardar perfil
saveProfileBtn.addEventListener("click", async () => {
    const name = displayNameInput.value.trim();
    if (!name) return alert("Poné tu nombre");

    localStorage.setItem("snapshare_name", name);
    localName = name;

    // Foto de perfil
    if (profilePicInput.files.length > 0) {
        const file = profilePicInput.files[0];
        const storageRef = sRef(storage, "profilePics/" + auth.currentUser.uid);
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        localStorage.setItem("snapshare_pic", url);
        localPic = url;
    }

    alert("Perfil guardado");
});

// --------------------------------------
//       ENVIAR MENSAJES CON MULTIMEDIA
// --------------------------------------
messageForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const text = messageInput.value.trim();
    const file = mediaInput.files[0];

    let mediaURL = "";
    let mediaType = "";

    if (file) {
        const storageRef = sRef(storage, "messages/" + Date.now() + "_" + file.name);
        await uploadBytes(storageRef, file);
        mediaURL = await getDownloadURL(storageRef);
        mediaType = file.type.startsWith("video") ? "video" : "image";
    }

    const payload = {
        uid: auth.currentUser.uid,
        name: localName,
        pic: localPic,
        text,
        mediaURL,
        mediaType,
        likes: {},
        ts: Date.now()
    };

    await push(ref(db, "messages"), payload);

    messageInput.value = "";
    mediaInput.value = "";
});

// --------------------------------------
//       MOSTRAR MENSAJES + BOTONES
// --------------------------------------
onChildAdded(ref(db, "messages"), (snap) => {
    const msg = snap.val();
    const id = snap.key;

    const div = document.createElement("div");
    div.className = "message";
    if (msg.uid === auth.currentUser.uid) div.classList.add("own");

    // Foto + nombre
    div.innerHTML = `
        <div class="meta">
            <img src="${msg.pic || "https://i.imgur.com/6VBx3io.png"}" class="pfp">
            <strong>${msg.name}</strong>
            <span>${new Date(msg.ts).toLocaleString()}</span>
        </div>

        <p>${msg.text || ""}</p>
        ${msg.mediaType === "image" ? `<img class="media" src="${msg.mediaURL}">` : ""}
        ${msg.mediaType === "video" ? `<video class="media" controls src="${msg.mediaURL}"></video>` : ""}

        <div class="actions">
            <button class="likeBtn" data-id="${id}">❤️ ${msg.likes ? Object.keys(msg.likes).length : 0}</button>
            ${msg.uid === auth.currentUser.uid ? `<button class="delBtn" data-id="${id}">🗑️</button>` : ""}
        </div>
    `;

    messagesEl.appendChild(div);

    // Like
    div.querySelector(".likeBtn").addEventListener("click", () => toggleLike(id, msg.likes || {}));

    // Eliminar
    if (msg.uid === auth.currentUser.uid) {
        div.querySelector(".delBtn").addEventListener("click", () => deleteMessage(id));
    }
});

// --------------------------------------
//              LIKE
// --------------------------------------
function toggleLike(id, likes) {
    const uid = auth.currentUser.uid;

    if (likes[uid]) {
        likes[uid] = null;
    } else {
        likes[uid] = true;
    }

    update(ref(db, "messages/" + id), { likes });
}

// --------------------------------------
//              ELIMINAR
// --------------------------------------
function deleteMessage(id) {
    remove(ref(db, "messages/" + id));
    alert("Mensaje eliminado");
}
