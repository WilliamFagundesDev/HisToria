// Importando o Firebase
import { auth, db } from './firebase.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { ref, get, push, set } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// ==========================================
// SISTEMA DE ALERTAS
// ==========================================
function mostrarAlerta(mensagem, tipo = 'erro') {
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

// ==========================================
// LÓGICA DE CRIAÇÃO DA HISTÓRIA
// ==========================================
let currentUserData = null;
let currentUserUid = null;
let sequenciaJogadores = []; // Array que definirá a ordem de jogada

onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUserUid = user.uid;
        
        // Pega os dados do usuário criador
        const snapshot = await get(ref(db, 'usuarios/' + user.uid));
        if (snapshot.exists()) {
            currentUserData = snapshot.val();
            // O criador é automaticamente o primeiro da lista
            sequenciaJogadores.push({
                uid: currentUserUid,
                nome: currentUserData.nome,
                fotoPerfil: currentUserData.fotoPerfil,
                isCriador: true
            });
        }

        carregarAmigosParaSelecao();
        renderizarOrdem();
    } else {
        window.location.href = "index.html";
    }
});

// 1. CARREGAR AMIGOS DISPONÍVEIS
async function carregarAmigosParaSelecao() {
    const container = document.getElementById('lista-amigos-selecao');
    
    try {
        const amigosRef = ref(db, `usuarios/${currentUserUid}/amigos`);
        const snapshot = await get(amigosRef);
        
        container.innerHTML = '';
        
        if (!snapshot.exists()) {
            container.innerHTML = '<p class="empty-msg">Você precisa adicionar amigos para criar uma HisTória.</p>';
            return;
        }

        snapshot.forEach(child => {
            const amigo = child.val();
            // Passamos o JSON encodado no clique da div para acionar a lógica
            const amigoData = encodeURIComponent(JSON.stringify(amigo));
            
            container.innerHTML += `
                <div class="friend-card selectable-card" onclick="window.alternarAmigo('${amigoData}', this)">
                    <div class="friend-info">
                        <img src="${amigo.fotoPerfil}" alt="Avatar">
                        <div class="friend-details">
                            <h4 style="margin-bottom: 2px;">${amigo.nome}</h4>
                            <p style="color: #00d2ff; font-weight: bold;">Lvl ${amigo.level || 1}</p>
                        </div>
                    </div>
                    <div class="checkbox-indicator"></div>
                </div>
            `;
        });

    } catch (error) {
        console.error("Erro ao carregar amigos:", error);
        container.innerHTML = '<p class="empty-msg">Erro ao carregar lista de amigos.</p>';
    }
}

// 2. ADICIONAR / REMOVER DA SEQUÊNCIA
window.alternarAmigo = (amigoStr, element) => {
    const amigo = JSON.parse(decodeURIComponent(amigoStr));
    
    // Verifica se já está na lista
    const index = sequenciaJogadores.findIndex(j => j.uid === amigo.uid);

    if (index > -1) {
        // Se achou, remove da sequência e tira o visual verde
        sequenciaJogadores.splice(index, 1);
        element.classList.remove('selected');
    } else {
        // Se não achou, adiciona na sequência e coloca o visual verde
        sequenciaJogadores.push(amigo);
        element.classList.add('selected');
    }
    
    renderizarOrdem();
};

// 3. RENDERIZAR E MOVER A ORDEM DOS JOGADORES
function renderizarOrdem() {
    const container = document.getElementById('lista-ordem');
    container.innerHTML = '';

    if(sequenciaJogadores.length === 0) return;

    sequenciaJogadores.forEach((jogador, index) => {
        const isFirst = index === 0;
        const isLast = index === sequenciaJogadores.length - 1;
        
        // Mostra uma coroa e "(Você)" para o criador
        const tagCriador = jogador.isCriador 
            ? '<span style="color: #ffd700; font-size: 12px; margin-left: 5px;" title="Criador da Sala">👑 (Você)</span>' 
            : '';

        container.innerHTML += `
            <div class="friend-card order-card" style="display: flex; align-items: center; justify-content: space-between;">
                <div class="friend-info">
                    <div class="ordem-badge">${index + 1}º</div>
                    <img src="${jogador.fotoPerfil || 'Avatar/Avatar1.png'}" alt="Avatar" style="width: 40px; height: 40px;">
                    <div class="friend-details">
                        <h4 style="font-size: 14.5px;">${jogador.nome} ${tagCriador}</h4>
                    </div>
                </div>
                <div class="move-controls">
                    <button class="btn-move" onclick="window.moverJogador(${index}, -1)" ${isFirst ? 'disabled' : ''}>▲</button>
                    <button class="btn-move" onclick="window.moverJogador(${index}, 1)" ${isLast ? 'disabled' : ''}>▼</button>
                </div>
            </div>
        `;
    });
}

window.moverJogador = (index, direcao) => {
    const novaPosicao = index + direcao;
    
    // Verifica limites
    if (novaPosicao < 0 || novaPosicao >= sequenciaJogadores.length) return;

    // Troca os elementos de posição no array
    const temp = sequenciaJogadores[index];
    sequenciaJogadores[index] = sequenciaJogadores[novaPosicao];
    sequenciaJogadores[novaPosicao] = temp;

    renderizarOrdem();
};

// 4. SALVAR A HISTÓRIA NO FIREBASE
document.getElementById('btn-criar-historia').addEventListener('click', async () => {
    // Nova Captura do Nome da História
    const nomeHistoria = document.getElementById('nome-historia').value.trim();
    const rodadas = parseInt(document.getElementById('rodadas').value);
    const dificuldade = document.getElementById('dificuldade').value;

    // Validações
    if (!nomeHistoria) {
        return mostrarAlerta("Por favor, dê um nome para a sua HisTória!", "erro");
    }

    if (isNaN(rodadas) || rodadas < 2 || rodadas > 10) {
        return mostrarAlerta("O número de rodadas deve ser entre 2 e 10.", "erro");
    }

    if (sequenciaJogadores.length < 2) {
        return mostrarAlerta("Selecione pelo menos um amigo para jogar com você!", "erro");
    }

    const btnCriar = document.getElementById('btn-criar-historia');
    btnCriar.disabled = true;
    
    // Adiciona a animação de loading diretamente no botão
    btnCriar.innerHTML = '<div class="loader loader-btn"></div> Criando...';

    try {
        // Extrai apenas os UIDs para a base de dados
        const uidsAmigos = sequenciaJogadores
            .filter(j => j.uid !== currentUserUid)
            .map(j => j.uid);
            
        const uidsSequencia = sequenciaJogadores.map(j => j.uid);

        // Monta o Objeto com o Nome da História Adicionado
        const novaHistoriaPayload = {
            NomeHistoria: nomeHistoria, // <-- Nome salvo no Firebase
            Criador: currentUserUid,
            Amigos: uidsAmigos,
            Historia: "",
            Dificuldade: dificuldade,
            Rodadas: rodadas,
            Sequencia: uidsSequencia,
            Turno: uidsSequencia[0] // O turno inicia com o primeiro da sequência
        };

        // Salva na raiz "Historias" gerando um ID único aleatório (push)
        const historiasRef = ref(db, 'Historias');
        const novaHistoriaRef = push(historiasRef);
        await set(novaHistoriaRef, novaHistoriaPayload);

        mostrarAlerta("HisTória criada com sucesso! Prepare-se...", "sucesso");
        
        // Em um jogo real, redirecionaria para a tela do jogo passando o ID na URL
        // setTimeout(() => window.location.href = `jogo.html?id=${novaHistoriaRef.key}`, 2000);

        setTimeout(() => {
            btnCriar.disabled = false;
            btnCriar.innerHTML = "✨ Criar HisTória e Começar!";
            // Por enquanto recarregamos para limpar
            window.location.href = 'home.html';
        }, 2500);

    } catch (error) {
        console.error(error);
        mostrarAlerta("Erro ao criar HisTória. Tente novamente.", "erro");
        btnCriar.disabled = false;
        btnCriar.innerHTML = "✨ Criar HisTória e Começar!";
    }
});