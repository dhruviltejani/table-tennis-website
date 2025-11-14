/* ---------------- Firebase + App Logic (unchanged) ---------------- */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot, doc, deleteDoc
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyB0JXdGW0fpxhYYTnwTJEdlfasTqN0doco",
  authDomain: "tt-database-d6947.firebaseapp.com",
  projectId: "tt-database-d6947",
  storageBucket: "tt-database-d6947.firebasestorage.app",
  messagingSenderId: "279263894874",
  appId: "1:279263894874:web:f70d8c976380f0badc6763"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const usersCol = collection(db, 'users');
const gamesCol = collection(db, 'games');

let users = [];
let games = [];
let matchesVisible = false;

const ADMIN_PASSWORD = "69069";

onSnapshot(usersCol, snap => {
  users = snap.docs.map(d => ({ id:d.id, ...d.data() }));
  refreshAll();
});
onSnapshot(gamesCol, snap => {
  games = snap.docs.map(d => ({ id:d.id, ...d.data() }));
  refreshAll();
});

/* UI FUNCTIONS ------------------------------------------------------- */

window.toggleMatches = function(){
  matchesVisible = !matchesVisible;
  document.getElementById("matchesSection").style.display =
    matchesVisible ? "block" : "none";
};

window.openAdminModal = () => document.getElementById("adminModal").style.display="flex";
window.closeAdminModal = () => document.getElementById("adminModal").style.display="none";

window.adminLogout = function(){
  document.getElementById("adminDashboard").style.display="none";
  document.getElementById("navbar").style.display="flex";
  document.getElementById("userView").style.display="block";
  alert("Logged out successfully.");
};

/* Dark Mode Toggle --------------------------------------------------- */

window.toggleDarkMode = function(){
  document.body.classList.toggle("dark-mode");
  document.getElementById("darkModeBtn").textContent =
    document.body.classList.contains("dark-mode")
    ? "Light Mode"
    : "Dark Mode";
};

/* Admin Login -------------------------------------------------------- */

window.adminLogin = function(){
  let pass = document.getElementById("adminPass").value;
  if(pass === ADMIN_PASSWORD){
    closeAdminModal();
    document.getElementById("navbar").style.display="none";
    document.getElementById("userView").style.display="none";
    document.getElementById("adminDashboard").style.display="block";
  } else {
    document.getElementById("loginMsg").textContent = "Wrong password!";
  }
};

/* Add User ----------------------------------------------------------- */

window.addUser = async function(){
  let name = document.getElementById("userName").value.trim();
  if(!name){ alert("Enter name!"); return; }
  if(users.some(u => u.name.toLowerCase() === name.toLowerCase())){
    alert("User already exists.");
    return;
  }
  await addDoc(usersCol, { name, gamesPlayed:0, wins:0, losses:0 });
  document.getElementById("userName").value = "";
};

/* Add Game ----------------------------------------------------------- */

window.addGame = async function(){
  let p1 = document.getElementById("player1Select").value;
  let p2 = document.getElementById("player2Select").value;
  let s1 = Number(document.getElementById("score1").value);
  let s2 = Number(document.getElementById("score2").value);

  if(p1 === p2) return alert("Players must be different!");

  let winner = s1 > s2 ? p1 : s2 > s1 ? p2 : "Draw";

  await addDoc(gamesCol,{ p1,p2,s1,s2,winner, createdAt:Date.now() });

  document.getElementById("score1").value="";
  document.getElementById("score2").value="";
};

/* Delete User / Game -------------------------------------------------- */

window.deleteUser = async id => {
  if(confirm("Delete user?")) await deleteDoc(doc(db,'users',id));
};
window.deleteGame = async id => {
  if(confirm("Delete match?")) await deleteDoc(doc(db,'games',id));
};

/* Rendering ----------------------------------------------------------- */

function computeStats(){
  let map = {};
  users.forEach(u => map[u.name]={ gamesPlayed:0,wins:0,losses:0 });

  games.forEach(g=>{
    map[g.p1].gamesPlayed++;
    map[g.p2].gamesPlayed++;
    if(g.winner!=="Draw"){
      map[g.winner].wins++;
      let loser = g.winner===g.p1?g.p2:g.p1;
      map[loser].losses++;
    }
  });

  users = users.map(u=>({...u,...map[u.name]}));
}

function renderLeaderboard(){
  let tbody=document.getElementById("leaderboardTable");
  tbody.innerHTML="";

  let sorted=[...users].sort((a,b)=>{
    let pa=a.gamesPlayed?(a.wins/a.gamesPlayed):0;
    let pb=b.gamesPlayed?(b.wins/b.gamesPlayed):0;
    return pb-pa;
  });

  sorted.forEach((u,i)=>{
    let pct = u.gamesPlayed ? ((u.wins/u.gamesPlayed)*100).toFixed(1)+"%" : "0%";
    let medal = i===0?"🥇":i===1?"🥈":i===2?"🥉":i+1;

    tbody.innerHTML += `
      <tr>
        <td>${medal}</td>
        <td>${u.name}</td>
        <td>${u.gamesPlayed}</td>
        <td>${u.wins}</td>
        <td>${u.losses}</td>
        <td>${pct}</td>
      </tr>`;
  });
}

function renderUserGames(){
  let div=document.getElementById("gamesContainer");
  div.innerHTML="";

  if(games.length===0){
    document.getElementById("noGamesMsg").style.display="block";
    return;
  }
  document.getElementById("noGamesMsg").style.display="none";

  games.slice().reverse().forEach((g,i)=>{
    div.innerHTML += `
      <table class="glass">
        <thead><tr><th>Match ${i+1}</th><th>Winner: ${g.winner}</th></tr></thead>
      </table>
      <table class="glass">
        <thead><tr><th>Player</th><th>Score</th></tr></thead>
        <tbody>
          <tr><td>${g.p1}</td><td>${g.s1}</td></tr>
          <tr><td>${g.p2}</td><td>${g.s2}</td></tr>
        </tbody>
      </table><br>`;
  });
}

function renderAdminUsers(){
  let t=document.getElementById("userTable");
  t.innerHTML="";
  users.forEach(u=>{
    t.innerHTML+=`
      <tr>
        <td>${u.name}</td>
        <td><button class="delete-btn" onclick="deleteUser('${u.id}')">X</button></td>
      </tr>`;
  });
}

function renderAdminGames(){
  let t=document.getElementById("adminGameTable");
  t.innerHTML="";
  games.slice().reverse().forEach((g,i)=>{
    t.innerHTML+=`
      <tr>
        <td>${i+1}</td>
        <td>${g.p1}</td><td>${g.s1}</td>
        <td>${g.p2}</td><td>${g.s2}</td>
        <td>${g.winner}</td>
        <td><button class="delete-btn" onclick="deleteGame('${g.id}')">X</button></td>
      </tr>`;
  });
}

function updateDropdowns(){
  let p1=document.getElementById("player1Select");
  let p2=document.getElementById("player2Select");
  p1.innerHTML="";
  p2.innerHTML="";
  users.forEach(u=>{
    p1.innerHTML+=`<option>${u.name}</option>`;
    p2.innerHTML+=`<option>${u.name}</option>`;
  });
}

window.refreshAll = function(){
  computeStats();
  renderLeaderboard();
  renderUserGames();
  renderAdminUsers();
  renderAdminGames();
  updateDropdowns();
};