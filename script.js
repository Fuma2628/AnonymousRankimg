const screens = {
    home: document.getElementById("homeScreen"),
    create: document.getElementById("createScreen"),
    participant: document.getElementById("participantScreen"),
    voteSetup: document.getElementById("voteSetupScreen"),
    vote: document.getElementById("voteScreen"),
    result: document.getElementById("resultScreen"),
    history: document.getElementById("historyScreen"),
    admin: document.getElementById("adminScreen")
};

let theme = "";
let participants = [];
let voteOrder = [];
let currentVoterIndex = 0;

// タップ選択の管理用変数
let selectedElement = null; 

let allVotes = [];
let historyData = loadHistory();
let lastResult = null;

/* =========================
   LocalStorage
========================= */
function loadHistory(){
    const data = localStorage.getItem("rankingHistory");
    return data ? JSON.parse(data) : [];
}

function saveHistory(){
    localStorage.setItem("rankingHistory", JSON.stringify(historyData));
}

/* =========================
   画面切り替え
========================= */
function show(screen){
    if(!screen) return; 

    Object.values(screens).forEach(s => {
        if(s) s.classList.add("hidden");
    });

    screen.classList.remove("hidden");
    selectedElement = null; // 画面切り替え時に選択をリセット
}

/* =========================
   ホーム
========================= */
document.getElementById("createBtn").onclick = () => {
    show(screens.create);
};

document.getElementById("historyBtn").onclick = () => {
    renderHistory();
    show(screens.history);
};

// 設定（管理者）ボタン
document.getElementById("adminBtn").onclick = () => {
    document.getElementById("adminPasswordInput").value = "";
    document.getElementById("adminAuthArea").classList.remove("hidden");
    document.getElementById("adminContentArea").classList.add("hidden");
    show(screens.admin);
};

/* =========================
   管理者モード
========================= */
document.getElementById("adminLoginBtn").onclick = () => {
    const passwordInput = document.getElementById("adminPasswordInput").value;
    
    if (passwordInput === "1228") {
        document.getElementById("adminAuthArea").classList.add("hidden");
        document.getElementById("adminContentArea").classList.remove("hidden");
        renderAdminDetails();
    } else {
        alert("パスワードが違います");
    }
};

function renderAdminDetails() {
    const list = document.getElementById("adminDetailsList");
    if (!list) return;

    if (historyData.length === 0) {
        list.innerHTML = "<p>まだ投票データ（履歴）がありません</p>";
        return;
    }

    let html = "";
    historyData.forEach((h, index) => {
        html += `
            <div style="margin-bottom:20px;padding:15px;background:#fff3cd;border:1px solid #ffeeba;border-radius:10px;text-align:left;">
                <h3 style="margin-top:0;border-bottom:2px solid #ffc107;padding-bottom:5px;">お題：${h.theme}</h3>
        `;
        if (h.votes && h.votes.length > 0) {
            h.votes.forEach(v => {
                html += `
                    <div style="margin-bottom:10px; padding-left:10px; border-left:3px solid #6c757d;">
                        <strong>👤 ${v.voter} さんの投票結果:</strong>
                        <ol style="margin:5px 0 0 20px; padding:0;">
                `;
                v.ranking.forEach(name => {
                    html += `<li>${name}</li>`;
                });
                html += `</ol></div>`;
            });
        } else {
            html += `<p style="color:gray;">投票の内訳データがありません。</p>`;
        }
        html += `</div>`;
    });
    list.innerHTML = html;
}

/* =========================
   お題作成
========================= */
document.getElementById("toParticipantBtn").onclick = () => {
    const input = document.getElementById("themeInput");
    if(!input || !input.value){
        alert("お題を入力してください");
        return;
    }
    theme = input.value;
    participants = [];
    voteOrder = [];
    allVotes = [];
    lastResult = null;
    currentVoterIndex = 0;
    document.getElementById("participantList").innerHTML = "";
    document.getElementById("themeTitle").innerText = "参加者：" + theme;
    show(screens.participant);
};

/* =========================
   参加者追加
========================= */
document.getElementById("addBtn").onclick = () => {
    const input = document.getElementById("nameInput");
    if(!input || !input.value) return;
    participants.push(input.value);
    input.value = "";
    renderParticipants();
};

function renderParticipants(){
    const list = document.getElementById("participantList");
    if(!list) return;
    list.innerHTML = "";
    participants.forEach((p,i)=>{
        const div = document.createElement("div");
        div.className = "participant";
        div.innerHTML = `
            <span>${p}</span>
            <button onclick="removeP(${i})">×</button>
        `;
        list.appendChild(div);
    });
}

window.removeP = (i)=>{
    participants.splice(i,1);
    renderParticipants();
};

/* =========================
   投票順設定
========================= */
document.getElementById("toVoteSetupBtn").onclick = () => {
    if(participants.length < 2){
        alert("2人以上必要");
        return;
    }
    voteOrder = [...participants];
    renderSortable();
    show(screens.voteSetup);
};

/* =========================
   並び替え（ふたつを順にタップして入れ替え）
========================= */
function renderSortable(){
    const list = document.getElementById("sortableList");
    if(!list) return;
    list.innerHTML = "";
    selectedElement = null;

    voteOrder.forEach(p=>{
        const li = document.createElement("li");
        li.textContent = p;
        
        li.onclick = () => {
            if (!selectedElement) {
                // 1人目の選択
                selectedElement = li;
                li.classList.add("selected");
            } else if (selectedElement === li) {
                // 同じ人をもう一度タップしたら選択解除
                li.classList.remove("selected");
                selectedElement = null;
            } else {
                // 2人目の選択 -> 順番を入れ替える
                const textA = selectedElement.textContent;
                const textB = li.textContent;
                
                selectedElement.textContent = textB;
                li.textContent = textA;
                
                selectedElement.classList.remove("selected");
                selectedElement = null;
            }
        };
        list.appendChild(li);
    });
}

/* =========================
   投票開始
========================= */
document.getElementById("toVoteBtn").onclick = () => {
    const nodes = document.querySelectorAll("#sortableList li");
    voteOrder = [...nodes].map(li => li.textContent);
    currentVoterIndex = 0;
    allVotes = [];
    lastResult = null;
    loadVoteScreen();
    show(screens.vote);
};

/* =========================
   投票画面（名前タップ → 枠タップで選択）
========================= */
function loadVoteScreen(){
    const voter = voteOrder[currentVoterIndex];
    document.getElementById("voteTitle").innerText = `${voter}の「${theme}」ランキング`;

    const box = document.getElementById("rankBoxes");
    const list = document.getElementById("voteList");
    if(!box || !list) return;

    box.innerHTML = "";
    list.innerHTML = "";
    selectedElement = null;

    // 順位の枠（1位、2位...）
    voteOrder.forEach((p,i)=>{
        const b = document.createElement("div");
        b.className = "rankBox";
        b.textContent = `${i+1}位`;

        b.onclick = () => {
            if (selectedElement) {
                // すでに誰かが他の枠に設定されていたら、その枠をリセットする
                const currentName = selectedElement.textContent;
                const allBoxes = document.querySelectorAll(".rankBox");
                allBoxes.forEach((otherBox, idx) => {
                    if (otherBox.textContent === currentName) {
                        otherBox.textContent = `${idx+1}位`;
                    }
                });

                // 枠に選択した名前を入れる
                b.textContent = currentName;
                
                // 選択状態を解除
                selectedElement.classList.remove("selected");
                selectedElement = null;
            }
        };
        box.appendChild(b);
    });

    // 下の名前リスト
    voteOrder.forEach(p=>{
        const li = document.createElement("li");
        li.textContent = p;

        li.onclick = () => {
            if (selectedElement) {
                selectedElement.classList.remove("selected");
            }
            // タップした名前を選択状態にする
            selectedElement = li;
            li.classList.add("selected");
        };
        list.appendChild(li);
    });
}

/* =========================
   投票送信
========================= */
document.getElementById("submitVoteBtn").onclick = () => {
    const boxes = document.querySelectorAll(".rankBox");
    let ranking = [];

    for(let i = 0; i < boxes.length; i++){
        const text = boxes[i].textContent;
        if(text === `${i+1}位`){
            alert("全順位を埋めてください");
            return;
        }
        ranking.push(text);
    }

    allVotes.push({
        voter: voteOrder[currentVoterIndex],
        ranking: ranking
    });

    currentVoterIndex++;

    if(currentVoterIndex < voteOrder.length){
        loadVoteScreen();
    } else {
        calculateResult();
        historyData.push({
            theme,
            votes: allVotes,
            result: lastResult
        });
        saveHistory();
        renderResult();
        show(screens.result);
    }
};

/* =========================
   集計・同率順位・結果・履歴・戻る（変更なし）
========================= */
function calculateResult(){
    const n = voteOrder.length;
    let scoreMap = {};
    voteOrder.forEach(p=>{ scoreMap[p] = 0; });
    allVotes.forEach(vote=>{
        vote.ranking.forEach((name,index)=>{
            scoreMap[name] += (n - index);
        });
    });
    lastResult = scoreMap;
}

function formatRanking(sorted){
    let result = [];
    let rank = 1;
    let skip = 0;
    let prevScore = null;
    for(let i = 0; i < sorted.length; i++){
        const [name, score] = sorted[i];
        if(prevScore !== null){
            if(score === prevScore){
                skip++;
            } else {
                rank += skip + 1;
                skip = 0;
            }
        }
        result.push({ rank, name });
        prevScore = score;
    }
    return result;
}

function renderResult(){
    const list = document.getElementById("resultList");
    if(!list) return;
    let sorted = Object.entries(lastResult).sort((a,b)=>b[1]-a[1]);
    let ranked = formatRanking(sorted);
    let html = `<div style="padding:10px;background:#d1ecf1;border-radius:10px;"><h2>${theme} 最終ランキング</h2></div>`;
    ranked.forEach(r=>{ html += `<p>${r.rank}位：${r.name}</p>`; });
    list.innerHTML = html;
}

function renderHistory(){
    const list = document.getElementById("historyList");
    if(!list) return;
    if(historyData.length === 0){
        list.innerHTML = "<p>まだ履歴はありません</p>";
        return;
    }
    let html = "";
    historyData.forEach(h => {
        html += `<div style="margin-bottom:15px;padding:10px;background:#f5f5f5;border-radius:10px;"><h3>${h.theme}</h3>`;
        let sorted = Object.entries(h.result).sort((a,b)=>b[1]-a[1]);
        let ranked = formatRanking(sorted);
        ranked.forEach(r=>{ html += `<p>${r.rank}位：${r.name}</p>`; });
        html += `</div>`;
    });
    list.innerHTML = html;
}

document.getElementById("clearHistoryBtn").onclick = () => {
    const confirmDelete = confirm("これまでのすべてのランキング履歴と投票内訳が削除されます。本当によろしいですか？");
    if (confirmDelete) {
        historyData = [];
        saveHistory();
        renderHistory();
        alert("すべての履歴を削除しました。");
    }
};

document.querySelectorAll(".backBtn").forEach(btn=>{
    btn.onclick = () => show(screens.home);
});
