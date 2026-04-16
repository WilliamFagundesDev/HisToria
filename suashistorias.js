import { auth, db } from './firebase.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { ref, get } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

let currentUserUid = null;

onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserUid = user.uid;
        carregarHistorias();
    } else {
        window.location.href = "index.html";
    }
});

async function carregarHistorias() {
    const container = document.getElementById('lista-historias');
    
    try {
        const historiasRef = ref(db, 'Historias');
        const snapshot = await get(historiasRef);
        
        container.innerHTML = '';
        
        if (!snapshot.exists()) {
            container.innerHTML = '<p class="empty-msg">Você ainda não participa de nenhuma HisTória.</p>';
            return;
        }

        let temHistorias = false;

        snapshot.forEach(child => {
            const historiaData = child.val();
            const historiaId = child.key;

            // Verifica se o usuário faz parte da sequência de jogadores desta história
            if (historiaData.Sequencia && historiaData.Sequencia.includes(currentUserUid)) {
                temHistorias = true;
                
                const isFinalizado = historiaData.Finalizado === true;
                const isMinhaVez = !isFinalizado && historiaData.Turno === currentUserUid;
                
                const badgeHtml = isFinalizado 
                    ? `<span class="badge-turno nao">Finalizada</span>`
                    : (isMinhaVez 
                        ? `<span class="badge-turno sim">🚨 Sua Vez!</span>` 
                        : `<span class="badge-turno nao">Aguardando...</span>`);

                const classeCard = isMinhaVez ? 'historia-card-lista minha-vez' : 'historia-card-lista';

                container.innerHTML += `
                    <div class="${classeCard}" onclick="window.location.href='historia.html?id=${historiaId}'">
                        <div class="hist-card-header">
                            <h3>${historiaData.NomeHistoria || 'História Sem Nome'}</h3>
                            ${badgeHtml}
                        </div>
                        <div class="hist-card-info">
                            <span>🎭 Jogadores: ${historiaData.Sequencia.length}</span>
                            <span>🔄 Rodada: ${historiaData.RodadaAtual || 1}/${historiaData.Rodadas}</span>
                        </div>
                    </div>
                `;
            }
        });

        if (!temHistorias) {
            container.innerHTML = '<p class="empty-msg">Você ainda não participa de nenhuma HisTória.</p>';
        }

    } catch (error) {
        console.error("Erro ao buscar histórias:", error);
        container.innerHTML = '<p class="empty-msg" style="color: #ff4d4d;">Erro ao carregar as HisTórias.</p>';
    }
}