// Runs after Knife Rush inside Khel Dabba: adds a way back to the other games.
const back = () => { location.replace('index.html'); };
const gameBack = window.onAndroidBack;
window.onAndroidBack = () => { if (!gameBack()) back(); return true; };
const b = document.createElement('button');
b.className = 'btn alt'; b.textContent = 'All games'; b.onclick = back;
document.querySelector('#home .stack').insertBefore(b, document.getElementById('best'));
