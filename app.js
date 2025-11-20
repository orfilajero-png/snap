// app.js (module)
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getDatabase, ref as dbRef, push, onChildAdded, set, update, get, child, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-storage.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

// IMPORTANT: ya inicializaste tu app en index.html con initializeApp(firebaseConfig).
// Si prefieres hacerlo aquí, muévelo — pero evita inicializar 2 veces.

const auth = getAuth();
const db = getDatabase();
const storage = getStorage();

// UI
const emailEl = document.getElementById("email");
const passEl = document.getElementById("password");
const signupBtn = document.getElementById("signupBtn");
const signinBtn = document.getElementById("signinBtn");
const signoutBtn = document.getElementById("signoutBtn");
const userLabel = document.getElementById("userLabel");
const sendBtn = document.getElementById("sendBtn");
const messageText = document.getElementById("messageText");
const fileInput = document.getElementById("fileInput");
const feedEl = document.getElementById("feed");

signupBtn.onclick = async () => {
    try {
        const userCred = await createUserWithEmailAndPassword(auth, emailEl.value, passEl.value);
        console.log("Cuenta creada", userCred.user.uid);
    } catch (e) { alert("Error signup: " + e.message) }
};

signinBtn.onclick = async () => {
    try {
        const userCred = await signInWithEmailAndPassword(auth, emailEl.value, passEl.value);
        console.log("Entró:", userCred.user.uid);
    } catch (e) { alert("Error signin: " + e.message) }
};

signoutBtn.onclick = async () => {
    await signOut(auth);
};

// auth state
onAuthStateChanged(auth, user => {
    if (user) {
        userLabel.textContent = user.email;
        signoutBtn.style.display = "inline-block";
    } else {
        userLabel.textContent = "";
        signoutBtn.style.display = "none";
    }
});

// Send message: subir adjunto (si hay), guardar mensaje en Realtime DB
sendBtn.onclick = async () => {
    const user = auth.currentUser;
    if (!user) return alert("Inicia sesión primero.");
    const text = messageText.value.trim();
    if (!text && fileInput.files.length === 0) return alert("Mensaje vacío.");
    const msgRef = dbRef(db, "messages");
    const newMsgRef = push(msgRef);

    // preparar objeto de mensaje
    const msgObj = {
        uid: user.uid,
        name: user.email.split("@")[0],
        text: text || "",
        timestamp: Date.now()
    };

    // subir archivo si hay
    if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const storagePath = `attachments/${user.uid}/${newMsgRef.key}/${file.name}`;
        const sRef = storageRef(storage, storagePath);
        try {
            await uploadBytes(sRef, file);
            const url = await getDownloadURL(sRef);
            msgObj.attachments = {};
            msgObj.attachments["a1"] = { name: file.name, url, size: file.size };
        } catch (err) {
            console.error("Error upload:", err);
            alert("Error subiendo archivo.");
        }
    }

    // escribir mensaje
    await set(newMsgRef, msgObj);
    messageText.value = "";
    fileInput.value = "";
};

// Listener en tiempo real (nuevos mensajes)
const messagesDbRef = dbRef(db, "messages");
onChildAdded(messagesDbRef, (snap) => {
    const id = snap.key;
    const m = snap.val();
    renderMessage(id, m);
});

function renderMessage(id, m) {
    const div = document.createElement("div");
    div.className = "message";
    div.id = "msg_" + id;

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.innerHTML = `<strong>${escapeHtml(m.name || "Anon")}</strong><small>${new Date(m.timestamp).toLocaleString()}</small>`;

    const body = document.createElement("div");
    body.className = "body";
    body.textContent = m.text || "";

    const attachments = document.createElement("div");
    attachments.className = "attachments";
    if (m.attachments) {
        for (const k in m.attachments) {
            const a = m.attachments[k];
            const aEl = document.createElement("a");
            aEl.href = a.url;
            aEl.target = "_blank";
            aEl.textContent = a.name;
            attachments.appendChild(aEl);
        }
    }

    const actions = document.createElement("div");
    actions.className = "actions";
    // Reacciones simples (like)
    const likeBtn = document.createElement("button");
    likeBtn.textContent = `👍 (${countReactions(m, "like")})`;
    likeBtn.onclick = () => toggleReaction(id, "like");
    actions.appendChild(likeBtn);

    // Comentarios (simple UI inline)
    const commentInput = document.createElement("input");
    commentInput.placeholder = "Comentar...";
    const commentBtn = document.createElement("button");
    commentBtn.textContent = "Comentar";
    commentBtn.onclick = () => postComment(id, commentInput.value);

    const commentsDiv = document.createElement("div");
    commentsDiv.className = "comments";
    if (m.comments) {
        for (const cid in m.comments) {
            const c = m.comments[cid];
            const p = document.createElement("div");
            p.textContent = `${c.name}: ${c.text}`;
            commentsDiv.appendChild(p);
        }
    }

    div.appendChild(meta);
    div.appendChild(body);
    div.appendChild(attachments);
    div.appendChild(actions);
    div.appendChild(commentInput);
    div.appendChild(commentBtn);
    div.appendChild(commentsDiv);

    feedEl.prepend(div);
}

// helpers
function escapeHtml(s) { return s ? s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]) : ""; }
function countReactions(msgObj, kind) {
    if (!msgObj || !msgObj.reactions || !msgObj.reactions[kind]) return 0;
    return Object.keys(msgObj.reactions[kind]).length;
}

// Toggle reaction: usamos update en path messages/{id}/reactions/{kind}/{uid}
async function toggleReaction(messageId, kind) {
    const user = auth.currentUser;
    if (!user) return alert("Inicia sesión primero.");
    const path = `messages/${messageId}/reactions/${kind}/${user.uid}`;
    const refPath = dbRef(db, path);
    // leer estado actual
    const snap = await get(refPath);
    if (snap.exists()) {
        // ya reaccionó -> quitar
        await set(refPath, null);
    } else {
        await set(refPath, true);
    }
}

// Post comment
async function postComment(messageId, text) {
    const user = auth.currentUser;
    if (!user) return alert("Inicia sesión.");
    if (!text || !text.trim()) return;
    const cRef = push(dbRef(db, `messages/${messageId}/comments`));
    await set(cRef, { uid: user.uid, name: user.email.split("@")[0], text: text.trim(), timestamp: Date.now() });
}
