/**
 * YST ELITE PLANNER PRO | Engine v9.0
 * Features: Background Alarms, Multi-Sound Engine, Start Mission Flow, Standalone PWA Logic
 */

const SOUND_LIBRARY = {
    classic: [600, 800, 600, 800],
    zen: [400, 440, 480],
    alert: [1000, 100, 1000, 100],
    hero: [523, 659, 783, 1046],
    vibes: [300, 350, 400]
};

const LANG = {
    ar: { greet: "أهلاً بك، ", focus: "يتم الآن تنفيذ المهمة...", end: "إيقاف", mission_start: "ابدأ المهمة" },
    en: { greet: "Hello, ", focus: "Mission in progress...", end: "Stop", mission_start: "Start Mission" }
};

let STATE = {
    user: { name: '' },
    tasks: [],
    settings: { lang: 'ar', theme: 'light', sound_enabled: true },
    activeMission: null
};

const DB_KEY = 'YST_V9_ELITE';

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    if (!STATE.user.name) {
        document.getElementById('identityScreen').style.display = 'flex';
    } else {
        initApp();
    }
});

function initApp() {
    document.getElementById('identityScreen').style.display = 'none';
    applySettings();
    renderTasks();
    checkInstallStatus();
    startMasterClock();

    // Request Notifications Permission
    if ("Notification" in window) {
        Notification.requestPermission();
    }
}

// --- MISSION CONTROL ---
function startMission(taskId) {
    const t = STATE.tasks.find(x => x.id === taskId);
    if (!t) return;

    STATE.activeMission = t;
    const overlay = document.getElementById('missionOverlay');
    overlay.style.display = 'flex';
    document.getElementById('missionTitle').innerText = t.title;

    // Start Visual Timer (Mock for now, can be Pomodoro)
    let sec = 0;
    STATE.missionInterval = setInterval(() => {
        sec++;
        const m = Math.floor(sec / 60).toString().padStart(2, '0');
        const s = (sec % 60).toString().padStart(2, '0');
        document.getElementById('missionTime').innerText = `${m}:${s}`;
    }, 1000);

    triggerHaptic();
}

function stopMission() {
    clearInterval(STATE.missionInterval);
    document.getElementById('missionOverlay').style.display = 'none';
    STATE.activeMission = null;
}

// --- ALARM & NOTIFICATION ENGINE ---
function startMasterClock() {
    setInterval(() => {
        const now = new Date();
        const curTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

        STATE.tasks.forEach(t => {
            if (t.time === curTime && !t.done && !t.notified) {
                t.notified = true;
                fireExtremeAlarm(t);
                saveData();
            }
        });
    }, 1000);
}

function fireExtremeAlarm(task) {
    // 1. Visual Alert
    const alertDiv = document.getElementById('fullPageAlert');
    alertDiv.style.display = 'flex';
    document.getElementById('alertTaskName').innerText = task.title;

    // 2. Audio Alert
    playComplexSound(task.sound || 'classic');

    // 3. System Notification
    if (Notification.permission === "granted") {
        new Notification("YST Elite Pro ⏰", {
            body: task.title,
            icon: "https://cdn-icons-png.flaticon.com/512/2693/2693507.png",
            vibrate: [200, 100, 200]
        });
    }
}

function stopAlert() {
    document.getElementById('fullPageAlert').style.display = 'none';
    // Logic to stop looping sound could go here
}

function playComplexSound(theme) {
    const freqs = SOUND_LIBRARY[theme] || SOUND_LIBRARY.classic;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();

    freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.connect(g); g.connect(ctx.destination);
        osc.frequency.setValueAtTime(f, ctx.currentTime + (i * 0.3));
        g.gain.setValueAtTime(0.3, ctx.currentTime + (i * 0.3));
        g.gain.setTargetAtTime(0, ctx.currentTime + (i * 0.3) + 0.2, 0.05);
        osc.start(ctx.currentTime + (i * 0.3));
        osc.stop(ctx.currentTime + (i * 0.3) + 0.3);
    });
}

// --- TASK LOGIC ---
function renderTasks() {
    const list = document.getElementById('tasksContainer');
    list.innerHTML = '';

    STATE.tasks.sort((a, b) => a.time.localeCompare(b.time)).forEach(t => {
        const div = document.createElement('div');
        div.className = `task-item ${t.done ? 'done' : ''} ${t.priority === 'high' ? 'btn-prio-high' : ''}`;
        div.innerHTML = `
            <div class="check-btn" onclick="toggleTask(${t.id})">${t.done ? '✔' : ''}</div>
            <div style="flex:1">
                <div style="font-weight:800;">${t.title} ${t.priority === 'high' ? '🚩' : ''}</div>
                <div style="font-size:0.75rem; color:var(--primary);">${t.time}</div>
            </div>
            <button class="btn-start" onclick="startMission(${t.id})">بدء</button>
            <div style="opacity:0.2; margin-right:10px;" onclick="deleteTask(${t.id})">🗑</div>
        `;
        list.appendChild(div);
    });

    updateHeaderStats();
}

// --- UTILS & PWA ---
function checkInstallStatus() {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    if (!isStandalone) {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            window.deferredPrompt = e;
            document.getElementById('installGate').style.display = 'flex';
        });
    }
}

function triggerInstall() {
    if (window.deferredPrompt) {
        window.deferredPrompt.prompt();
        document.getElementById('installGate').style.display = 'none';
    }
}

function triggerHaptic() { if (navigator.vibrate) navigator.vibrate([100, 50, 100]); }
function saveData() { localStorage.setItem(DB_KEY, JSON.stringify(STATE)); }
function loadData() { const d = localStorage.getItem(DB_KEY); if (d) Object.assign(STATE, JSON.parse(d)); }
function toggleTheme() { STATE.theme = STATE.theme === 'dark' ? 'light' : 'dark'; document.body.dataset.theme = STATE.theme; saveData(); }
function navigate(p) {
    document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
    document.getElementById(p).classList.add('active');
    document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === p));
}

// Global Binders
window.setUserName = () => {
    const val = document.getElementById('userNameInput').value.trim();
    if (val) { STATE.user.name = val; saveData(); initApp(); }
};
window.saveTask = () => {
    const title = document.getElementById('taskTitle').value;
    const time = document.getElementById('taskTime').value;
    const priority = document.getElementById('taskPrio').value;
    const sound = document.getElementById('taskSound').value;
    if (!title || !time) return;
    STATE.tasks.push({ id: Date.now(), title, time, priority, sound, done: false, notified: false });
    saveData(); renderTasks(); closeModal();
};
window.toggleTask = (id) => { const t = STATE.tasks.find(x => x.id === id); if (t) { t.done = !t.done; saveData(); renderTasks(); } };
window.deleteTask = (id) => { STATE.tasks = STATE.tasks.filter(x => x.id !== id); saveData(); renderTasks(); };
window.startMission = startMission;
window.stopMission = stopMission;
window.stopAlert = stopAlert;
window.triggerInstall = triggerInstall;
window.navigate = navigate;
window.toggleTheme = toggleTheme;
window.openModal = () => document.getElementById('addModal').style.display = 'flex';
window.closeModal = () => document.getElementById('addModal').style.display = 'none';

function updateHeaderStats() {
    const done = STATE.tasks.filter(x => x.done).length;
    document.getElementById('headerGreeting').innerText = `أهلاً ${STATE.user.name}`;
    document.getElementById('headerStatus').innerText = `${done} من ${STATE.tasks.length} مهام محققة 🏆`;
}

function applySettings() {
    document.body.dataset.theme = STATE.theme;
}
