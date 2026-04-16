// Importando o Firebase
import { auth, db } from './firebase.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { ref, get, set, remove, query, orderByChild, equalTo, onValue } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// ==========================================
// SISTEMA DE ALERTAS (Reutilizado)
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
// LÓGICA DE AMIGOS
// ==========================================
let currentUserData = null;
let currentUserUid = null;

onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUserUid = user.uid;
        
        // Pega os dados do usuário logado para enviar junto nas solicitações
        const snapshot = await get(ref(db, 'usuarios/' + user.uid));
        if(snapshot.exists()){
            currentUserData = snapshot.val();
        }

        // Inicia escutas em tempo real (Realtime Database)
        escutarSolicitacoes();
        escutarAmigos();
    }
});

// 1. ENVIAR SOLICITAÇÃO DE AMIZADE
document.getElementById('form-add-amigo').addEventListener('submit', async (e) => {
    e.preventDefault();
    const emailAlvo = document.getElementById('email-amigo').value.trim();
    const btnEnviar = document.getElementById('btn-enviar-solicitacao');
    
    if(!currentUserData) return;

    if(emailAlvo.toLowerCase() === currentUserData.email.toLowerCase()){
        return mostrarAlerta("Você não pode adicionar a si mesmo!", "erro");
    }

    // Aciona o Loading no Botão
    btnEnviar.disabled = true;
    btnEnviar.innerHTML = '<div class="loader loader-btn"></div>';

    try {
        // Correção: Busca todos os utilizadores e filtra localmente para evitar o erro de .indexOn do Firebase
        const snapshot = await get(ref(db, 'usuarios'));
        let alvoUid = null;
        let alvoData = null;

        if (snapshot.exists()) {
            // Percorre todos os utilizadores até encontrar um email correspondente
            snapshot.forEach(child => { 
                const userData = child.val();
                if (userData.email && userData.email.toLowerCase() === emailAlvo.toLowerCase()) {
                    alvoUid = child.key; 
                    alvoData = userData; 
                }
            });
        }

        // Se encontrou o UID do jogador alvo
        if (alvoUid) {
            // Verifica se já é amigo
            const checkAmigo = await get(ref(db, `usuarios/${currentUserUid}/amigos/${alvoUid}`));
            if(checkAmigo.exists()){
                btnEnviar.disabled = false;
                btnEnviar.innerText = "Enviar";
                return mostrarAlerta("Vocês já são amigos!", "erro");
            }

            // Verifica se a solicitação já foi enviada antes
            const checkSolicitacao = await get(ref(db, `usuarios/${alvoUid}/solicitacoespendentes/${currentUserUid}`));
            if(checkSolicitacao.exists()){
                btnEnviar.disabled = false;
                btnEnviar.innerText = "Enviar";
                return mostrarAlerta("Você já enviou uma solicitação para este jogador!", "erro");
            }

            // Grava na pasta de "solicitacoespendentes" do alvo
            await set(ref(db, `usuarios/${alvoUid}/solicitacoespendentes/${currentUserUid}`), {
                uid: currentUserUid,
                nome: currentUserData.nome,
                email: currentUserData.email,
                fotoPerfil: currentUserData.fotoPerfil
            });

            mostrarAlerta("Solicitação enviada com sucesso!", "sucesso");
            document.getElementById('email-amigo').value = '';
        } else {
            mostrarAlerta("Nenhum jogador encontrado com este e-mail.", "erro");
        }
    } catch (error) {
        console.error(error);
        mostrarAlerta("Erro ao buscar jogador.", "erro");
    }

    // Retira o Loading do Botão
    btnEnviar.disabled = false;
    btnEnviar.innerText = "Enviar";
});

// 2. ESCUTAR SOLICITAÇÕES PENDENTES
function escutarSolicitacoes() {
    const reqRef = ref(db, `usuarios/${currentUserUid}/solicitacoespendentes`);
    onValue(reqRef, (snapshot) => {
        const container = document.getElementById('lista-solicitacoes');
        const badge = document.getElementById('badge-solicitacoes');
        container.innerHTML = '';
        
        if(!snapshot.exists()){
            container.innerHTML = '<p class="empty-msg">Nenhuma solicitação no momento.</p>';
            badge.innerText = '0';
            return;
        }

        let contagem = 0;
        snapshot.forEach(child => {
            contagem++;
            const data = child.val();
            container.innerHTML += `
                <div class="friend-card">
                    <div class="friend-info">
                        <img src="${data.fotoPerfil}" alt="Avatar">
                        <div class="friend-details">
                            <h4>${data.nome}</h4>
                            <p>${data.email}</p>
                        </div>
                    </div>
                    <div class="friend-actions">
                        <button class="btn-icon accept" onclick="window.aceitarAmizade('${data.uid}', '${data.nome}', '${data.fotoPerfil}', '${data.email}')">✓</button>
                        <button class="btn-icon reject" onclick="window.recusarAmizade('${data.uid}')">✖</button>
                    </div>
                </div>
            `;
        });
        badge.innerText = contagem;
    });
}

// 3. ESCUTAR LISTA DE AMIGOS
function escutarAmigos() {
    const amigosRef = ref(db, `usuarios/${currentUserUid}/amigos`);
    onValue(amigosRef, (snapshot) => {
        const container = document.getElementById('lista-amigos');
        const badge = document.getElementById('badge-amigos');
        container.innerHTML = '';
        
        if(!snapshot.exists()){
            container.innerHTML = '<p class="empty-msg">Você ainda não tem amigos adicionados.</p>';
            badge.innerText = '0';
            return;
        }

        let contagem = 0;
        snapshot.forEach(child => {
            contagem++;
            const data = child.val();
            container.innerHTML += `
                <div class="friend-card">
                    <div class="friend-info">
                        <img src="${data.fotoPerfil}" alt="Avatar">
                        <div class="friend-details">
                            <h4>${data.nome}</h4>
                            <p>${data.email}</p>
                        </div>
                    </div>
                    <div class="friend-actions">
                        <button class="btn-icon chat" title="Enviar Mensagem">💬</button>
                    </div>
                </div>
            `;
        });
        badge.innerText = contagem;
    });
}

// ==========================================
// FUNÇÕES GLOBAIS (Para os botões HTML)
// ==========================================

window.aceitarAmizade = async (uidAmigo, nomeAmigo, fotoAmigo, emailAmigo) => {
    try {
        // 1. Adiciona o amigo na minha lista
        await set(ref(db, `usuarios/${currentUserUid}/amigos/${uidAmigo}`), {
            uid: uidAmigo,
            nome: nomeAmigo,
            fotoPerfil: fotoAmigo,
            email: emailAmigo
        });

        // 2. Me adiciona na lista do amigo
        await set(ref(db, `usuarios/${uidAmigo}/amigos/${currentUserUid}`), {
            uid: currentUserUid,
            nome: currentUserData.nome,
            fotoPerfil: currentUserData.fotoPerfil,
            email: currentUserData.email
        });

        // 3. Remove a solicitação pendente
        await remove(ref(db, `usuarios/${currentUserUid}/solicitacoespendentes/${uidAmigo}`));
        
        mostrarAlerta(`Você e ${nomeAmigo} agora são amigos!`, 'sucesso');
    } catch(e) {
        mostrarAlerta('Erro ao aceitar pedido.', 'erro');
    }
};

window.recusarAmizade = async (uidAmigo) => {
    try {
        await remove(ref(db, `usuarios/${currentUserUid}/solicitacoespendentes/${uidAmigo}`));
    } catch(e) {
        mostrarAlerta('Erro ao recusar pedido.', 'erro');
    }
};