// Importando o Firebase
import { auth, db } from './firebase.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { ref, get } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

let currentUserUid = null;

// Verifica a autenticação antes de carregar
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserUid = user.uid;
        carregarRanking();
    } else {
        window.location.href = "index.html";
    }
});

async function carregarRanking() {
    const podioContainer = document.getElementById('podio-container');
    const listaContainer = document.getElementById('lista-ranking');
    
    try {
        const usersRef = ref(db, 'usuarios');
        const snapshot = await get(usersRef);
        
        if (snapshot.exists()) {
            let jogadores = [];
            
            // Transforma o objeto do Firebase em um array
            snapshot.forEach(child => {
                jogadores.push({
                    uid: child.key,
                    ...child.val()
                });
            });

            // Ordenação: 1º por Nível (Decrescente), 2º por XP (Decrescente)
            jogadores.sort((a, b) => {
                const levelA = a.level || 1;
                const levelB = b.level || 1;
                const xpA = a.xp || 0;
                const xpB = b.xp || 0;

                if (levelB !== levelA) {
                    return levelB - levelA;
                }
                return xpB - xpA;
            });

            renderizarPodio(jogadores.slice(0, 3));
            renderizarLista(jogadores.slice(3));

        } else {
            podioContainer.innerHTML = '<p class="empty-msg">Nenhum jogador encontrado.</p>';
        }
    } catch (error) {
        console.error("Erro ao carregar ranking:", error);
        podioContainer.innerHTML = '<p class="empty-msg" style="color: #ff4d4d;">Erro ao carregar o ranking.</p>';
    }
}

function renderizarPodio(top3) {
    const podioContainer = document.getElementById('podio-container');
    podioContainer.innerHTML = '';

    if (top3.length === 0) return;

    // Reorganiza a array para o display visual: 2º Esquerda, 1º Centro, 3º Direita
    const layoutPodio = [
        { data: top3[1], pos: 2, class: 'silver' },
        { data: top3[0], pos: 1, class: 'gold' },
        { data: top3[2], pos: 3, class: 'bronze' }
    ];

    layoutPodio.forEach(lugar => {
        if (!lugar.data) return; // Caso haja menos de 3 jogadores

        const level = lugar.data.level || 1;
        const ehEu = lugar.data.uid === currentUserUid ? 'is-me' : '';

        const stepHTML = `
            <div class="podio-step-wrapper ${lugar.class} ${ehEu}">
                <div class="podio-avatar-box">
                    <div class="medal-badge">${lugar.pos}º</div>
                    <img src="${lugar.data.fotoPerfil || 'Avatar/Avatar1.png'}" alt="${lugar.data.nome}">
                </div>
                <h4 class="podio-nome">${lugar.data.nome}</h4>
                <div class="podio-level">Lvl ${level}</div>
                <div class="podio-column step-${lugar.pos}">
                    <span class="xp-text">${lugar.data.xp || 0} XP</span>
                </div>
            </div>
        `;
        podioContainer.innerHTML += stepHTML;
    });
}

function renderizarLista(restantes) {
    const listaContainer = document.getElementById('lista-ranking');
    listaContainer.innerHTML = '';

    if (restantes.length === 0) {
        listaContainer.innerHTML = '<p class="empty-msg">Não há mais jogadores no ranking.</p>';
        return;
    }

    // A contagem começa a partir da 4ª posição
    let posicaoAtual = 4;

    restantes.forEach(jogador => {
        const level = jogador.level || 1;
        const ehEu = jogador.uid === currentUserUid ? 'is-me-list' : '';

        const itemHTML = `
            <div class="friend-card ranking-card ${ehEu}">
                <div class="friend-info">
                    <div class="ranking-position">#${posicaoAtual}</div>
                    <img src="${jogador.fotoPerfil || 'Avatar/Avatar1.png'}" alt="Avatar">
                    <div class="friend-details">
                        <h4>${jogador.nome}</h4>
                        <p class="ranking-xp-detail">${jogador.xp || 0} XP Acumulados</p>
                    </div>
                </div>
                <div class="ranking-level-badge">
                    Lvl ${level}
                </div>
            </div>
        `;
        listaContainer.innerHTML += itemHTML;
        posicaoAtual++;
    });
}