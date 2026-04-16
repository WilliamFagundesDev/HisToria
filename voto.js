import { db } from './firebase.js';
import { ref, set, get } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";
import { ganharXP } from './level.js';

// Variável de controlo para impedir que o utilizador faça spam de cliques
let processandoVoto = false;

// Sistema de alertas isolado para o voto.js manter o padrão visual
function mostrarAlertaVoto(mensagem, tipo = 'erro') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    const icone = tipo === 'sucesso' ? '✨' : '⚠️';
    toast.innerHTML = `<span class="icone">${icone}</span><span class="mensagem">${mensagem}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'fadeOutRight 0.4s ease forwards';
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

export function inicializarVotacao(historiaId, currentUserUid, historiaData, jogadoresInfo) {
    const container = document.getElementById('painel-votacao-container');
    
    // Segurança: se não estiver finalizado, nem tentamos desenhar nada
    if (!historiaData.Finalizado) {
        container.innerHTML = '';
        return;
    }

    const votos = historiaData.Votos || {};
    const jaVotou = votos[currentUserUid] !== undefined;

    // Faz a contagem de quantos votos cada jogador recebeu
    const contagemVotos = {};
    historiaData.Sequencia.forEach(uid => contagemVotos[uid] = 0);
    
    Object.values(votos).forEach(votedUid => {
        if (contagemVotos[votedUid] !== undefined) {
            contagemVotos[votedUid]++;
        }
    });

    let html = `
        <div class="votacao-panel">
            <h3 class="votacao-title">🏆 Votação de Destaque</h3>
            <p style="font-size: 13px; color: #9ba1b9; text-align: center; margin-bottom: 15px;">
                ${jaVotou ? 'A votação está a decorrer! Votos concedem +30 XP.' : 'Vote em quem escreveu o melhor trecho! (+30 XP)'}
            </p>
            <div class="opcoes-voto">
    `;

    historiaData.Sequencia.forEach(uid => {
        const isMe = uid === currentUserUid;
        const info = jogadoresInfo[uid] || { nome: 'Desconhecido', fotoPerfil: 'Avatar/Avatar1.png' };
        const qtdVotos = contagemVotos[uid] || 0;
        const meuVotoFoiNele = votos[currentUserUid] === uid;

        let acaoHTML = '';
        
        if (jaVotou) {
            // Se o utilizador atual já votou, mostra apenas os resultados
            acaoHTML = `
                <div class="votos-contagem">
                    ${meuVotoFoiNele ? '⭐' : ''} ${qtdVotos} Votos
                </div>
            `;
        } else {
            // Se ainda não votou
            if (isMe) {
                // Impede o voto em si próprio
                acaoHTML = `<span style="font-size: 12px; color: #4a4e69; font-weight: bold;">(Você)</span>`;
            } else {
                // Adiciona o botão de votação atrelando o ID do jogador ao data-attribute
                acaoHTML = `<button class="btn-votar btn-votar-acao" data-uid="${uid}">VOTAR</button>`;
            }
        }

        const classeCard = meuVotoFoiNele ? 'voto-card votado' : 'voto-card';

        html += `
            <div class="${classeCard}">
                <div class="voto-card-info">
                    <img src="${info.fotoPerfil}" alt="${info.nome}">
                    <span style="color: ${info.cor || '#fff'}">${info.nome}</span>
                </div>
                ${acaoHTML}
            </div>
        `;
    });

    html += `
            </div>
        </div>
    `;

    container.innerHTML = html;

    // Adiciona os eventos de clique a cada botão de voto recém-criado
    if (!jaVotou) {
        const botoes = container.querySelectorAll('.btn-votar-acao');
        botoes.forEach(btn => {
            btn.addEventListener('click', async () => {
                if (processandoVoto) return;
                processandoVoto = true;
                
                const votedUid = btn.getAttribute('data-uid');
                
                // Feedback visual de carregamento no botão
                btn.innerHTML = '<div class="loader loader-btn" style="border-width: 2px; width: 14px; height: 14px;"></div>';
                
                await computarVoto(historiaId, currentUserUid, votedUid);
                
                processandoVoto = false;
            });
        });
    }
}

async function computarVoto(historiaId, meuUid, votoUid) {
    try {
        const votoRef = ref(db, `Historias/${historiaId}/Votos/${meuUid}`);
        
        // Camada de Segurança: Vai ao Firebase confirmar se este utilizador não tem já um voto registado
        const snap = await get(votoRef);
        if (snap.exists()) {
            mostrarAlertaVoto("Já realizou o seu voto nesta história!", "erro");
            return;
        }

        // Regista quem votou em quem (Ex: "O William votou no Luccas")
        await set(votoRef, votoUid);

        // Atribui os 30 XP à conta do jogador que recebeu o voto
        await ganharXP(votoUid, 30);
        
        mostrarAlertaVoto("Voto registado com sucesso!", "sucesso");

    } catch (error) {
        console.error("Erro ao processar voto:", error);
        mostrarAlertaVoto("Erro ao registar o voto. Tente novamente.", "erro");
    }
}