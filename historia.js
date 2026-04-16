import { auth, db } from './firebase.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { ref, get, set, update, push, onValue } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";
import { palavrasFacil, palavrasMedio, palavrasDificil } from './palavras.js';
import { ganharXP } from './level.js';
import { inicializarVotacao } from './voto.js';

let currentUserUid = null;
let historiaId = new URLSearchParams(window.location.search).get('id');
let historiaData = null;
let jogadoresInfo = {}; // Armazenará os dados de perfil (nome, avatar, cor) de quem está na sala

// Cores seguindo o padrão da sua imagem de referência
const coresJogadores = ['#ffffff', '#b565d6', '#00d2ff', '#ffd700', '#ff4d4d', '#00ffaa'];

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

// Inicialização
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUserUid = user.uid;
        if(!historiaId) {
            window.location.href = "suashistorias.html";
            return;
        }
        await carregarJogadoresEIniciar();
    } else {
        window.location.href = "index.html";
    }
});

// 1. CARREGAR OS DADOS DOS JOGADORES 1 VEZ PARA TER AS CORES E AVATARES
async function carregarJogadoresEIniciar() {
    try {
        const snap = await get(ref(db, `Historias/${historiaId}`));
        if(!snap.exists()) {
            mostrarAlerta("História não encontrada!", "erro");
            setTimeout(() => window.location.href="suashistorias.html", 2000);
            return;
        }
        
        historiaData = snap.val();
        
        // Pega as informações detalhadas de cada utilizador que está na sequência
        await Promise.all(historiaData.Sequencia.map(async (uid, index) => {
            const userSnap = await get(ref(db, `usuarios/${uid}`));
            if(userSnap.exists()) {
                jogadoresInfo[uid] = { 
                    ...userSnap.val(), 
                    cor: coresJogadores[index % coresJogadores.length] 
                };
            }
        }));

        document.getElementById('loading-tela').style.display = 'none';
        document.getElementById('conteudo-historia').style.display = 'flex';

        // Agora liga o "escutador" (listener) em tempo real da sala!
        escutarHistoriaRealTime();

    } catch (e) {
        console.error(e);
        mostrarAlerta("Erro ao carregar a sala.", "erro");
    }
}

// 2. ESCUTAR MUDANÇAS NA HISTÓRIA (TEXTO E TURNOS)
function escutarHistoriaRealTime() {
    const historiaRef = ref(db, `Historias/${historiaId}`);
    onValue(historiaRef, (snapshot) => {
        if(snapshot.exists()) {
            historiaData = snapshot.val();
            renderizarTela();
        }
    });
}

// 3. RENDERIZAR TUDO NO ECRÃ
function renderizarTela() {
    document.getElementById('titulo-topbar').innerText = historiaData.NomeHistoria || 'HisTória';

    const isFinalizado = historiaData.Finalizado === true;
    const jogadorDaVezUid = historiaData.Turno;
    const isMinhaVez = !isFinalizado && (jogadorDaVezUid === currentUserUid);

    // Renderiza Cabeçalho "Vez de..."
    const txtVezDe = document.getElementById('texto-vez-de');
    if (isFinalizado) {
        txtVezDe.innerText = "História Finalizada!";
        txtVezDe.style.color = "#00ffaa";
    } else {
        const nomeVez = jogadoresInfo[jogadorDaVezUid]?.nome || 'Desconhecido';
        const corVez = jogadoresInfo[jogadorDaVezUid]?.cor || '#fff';
        txtVezDe.innerHTML = `Vez de <span style="color: ${corVez}">${nomeVez}</span>`;
    }

    // Renderiza a lista de Trechos
    const areaTexto = document.getElementById('area-de-texto');
    areaTexto.innerHTML = '';
    
    if (historiaData.Trechos) {
        // Formatar objetos do Firebase para Array
        const trechosArray = Object.values(historiaData.Trechos);
        
        trechosArray.forEach(trecho => {
            const cor = jogadoresInfo[trecho.uid]?.cor || '#ffffff';
            
            // Destaca a palavra obrigatória que ele usou, se houver
            let textoFormatado = trecho.texto;
            if(trecho.palavra) {
                // Regex case-insensitive para deixar a palavra a negrito e com cor especial
                const regex = new RegExp(`(${trecho.palavra})`, 'gi');
                textoFormatado = textoFormatado.replace(regex, `<span class="trecho-palavra" style="color: ${cor}">$1</span>`);
            }

            areaTexto.innerHTML += `<p class="trecho-texto" style="color: ${cor}">${textoFormatado}</p>`;
        });
    } else {
        areaTexto.innerHTML = '<p style="color: #9ba1b9; font-style: italic;">A história ainda não começou. Seja o primeiro a escrever!</p>';
    }
    
    // Rola para o final
    areaTexto.scrollTop = areaTexto.scrollHeight;

    // Renderiza Painel Direito (Jogadores)
    const painelJogadores = document.getElementById('lista-jogadores-painel');
    painelJogadores.innerHTML = '';
    historiaData.Sequencia.forEach(uid => {
        const info = jogadoresInfo[uid];
        // Destaca a foto se for a vez dele
        const bColor = (!isFinalizado && jogadorDaVezUid === uid) ? info.cor : 'transparent';
        
        painelJogadores.innerHTML += `
            <div class="jogador-item">
                <img src="${info.fotoPerfil}" alt="${info.nome}" style="border-color: ${bColor};">
                <span style="color: ${info.cor}">${info.nome}</span>
            </div>
        `;
    });

    // ==========================================
    // GARANTIA DO PAINEL DE VOTAÇÃO
    // Cria o contentor dinamicamente caso falte no HTML original
    // ==========================================
    let painelVotacaoContainer = document.getElementById('painel-votacao-container');
    if (!painelVotacaoContainer) {
        painelVotacaoContainer = document.createElement('div');
        painelVotacaoContainer.id = 'painel-votacao-container';
        const colDireita = document.querySelector('.historia-col-direita');
        if (colDireita) {
            colDireita.insertBefore(painelVotacaoContainer, document.getElementById('btn-escreva-agora'));
        }
    }

    const btnEscreva = document.getElementById('btn-escreva-agora');
    const areaEscrita = document.getElementById('area-escrita');

    // Lógica visual: Se acabou a história, mostra a votação e esconde o botão
    if (isFinalizado) {
        inicializarVotacao(historiaId, currentUserUid, historiaData, jogadoresInfo);
        
        if (btnEscreva) btnEscreva.style.display = 'none'; // Esconde totalmente o botão para dar destaque aos votos
        if (areaEscrita) areaEscrita.style.display = 'none';

    } else {
        if (painelVotacaoContainer) painelVotacaoContainer.innerHTML = ''; // Limpa se a história não tiver terminado
        
        if (isMinhaVez) {
            btnEscreva.disabled = false;
            btnEscreva.className = 'btn-escreva-agora habilitado';
            btnEscreva.innerText = "ESCREVA AGORA";
            // Apenas mostra o botão se a caixa de escrita não estiver aberta
            if (areaEscrita.style.display !== 'flex') {
                btnEscreva.style.display = 'block';
            }
        } else {
            btnEscreva.disabled = true;
            btnEscreva.className = 'btn-escreva-agora desabilitado';
            btnEscreva.innerText = "AGUARDE SUA VEZ";
            btnEscreva.style.display = 'block';
            areaEscrita.style.display = 'none'; // Esconde a caixa de texto se não for a minha vez
        }
    }
}

// 4. LÓGICA DE SORTEAR A PALAVRA (Clicar no Escreva Agora)
document.getElementById('btn-escreva-agora').addEventListener('click', async () => {
    const areaEscrita = document.getElementById('area-escrita');
    areaEscrita.style.display = 'flex';
    document.getElementById('btn-escreva-agora').style.display = 'none'; // Esconde o botão gigante
    
    // Rola o ecrã para a caixa de escrita
    areaEscrita.scrollIntoView({ behavior: 'smooth' });

    // Anti-F5: Verifica se já existe uma palavra sorteada para este turno salva no Firebase
    if (historiaData.PalavraSorteada) {
        document.getElementById('palavra-obrigatoria').innerText = historiaData.PalavraSorteada;
    } else {
        // Sorteia uma nova e SALVA imediatamente!
        const dif = historiaData.Dificuldade || 'Facil';
        let lista = palavrasFacil;
        if(dif === 'Medio') lista = palavrasMedio;
        if(dif === 'Dificil') lista = palavrasDificil;

        const sorteada = lista[Math.floor(Math.random() * lista.length)];
        
        // Exibe no ecrã e salva na base de dados
        document.getElementById('palavra-obrigatoria').innerText = sorteada;
        await update(ref(db, `Historias/${historiaId}`), { PalavraSorteada: sorteada });
    }
});

// 5. ENVIAR O TRECHO DE TEXTO
document.getElementById('btn-enviar-turno').addEventListener('click', async () => {
    const btnEnviar = document.getElementById('btn-enviar-turno');
    const inputTexto = document.getElementById('input-texto-jogador').value.trim();
    const palavraDaVez = historiaData.PalavraSorteada;

    if(!inputTexto) {
        return mostrarAlerta("Você precisa escrever alguma coisa!", "erro");
    }

    if(palavraDaVez && !inputTexto.toLowerCase().includes(palavraDaVez.toLowerCase())) {
        return mostrarAlerta(`Você não usou a palavra obrigatória: ${palavraDaVez}`, "erro");
    }

    btnEnviar.disabled = true;
    btnEnviar.innerHTML = '<div class="loader loader-btn"></div> Enviando...';

    try {
        // Calcula quem é o próximo
        const currentIndex = historiaData.Sequencia.indexOf(currentUserUid);
        const nextIndex = (currentIndex + 1) % historiaData.Sequencia.length;
        const nextTurnoUid = historiaData.Sequencia[nextIndex];

        let rodadaAtual = historiaData.RodadaAtual || 1;
        let isFinalizado = historiaData.Finalizado || false;

        // Se o próximo índice for 0 (voltou para o criador), significa que uma rodada completa acabou
        if (nextIndex === 0) {
            rodadaAtual++;
            if (rodadaAtual > historiaData.Rodadas) {
                isFinalizado = true; // Acabaram as rodadas estipuladas
                
                // Dar 10 XP para todos os participantes por concluírem a história!
                for (const jogadorUid of historiaData.Sequencia) {
                    await ganharXP(jogadorUid, 10);
                }
            }
        }

        // Salva o novo Trecho na subcoleção "Trechos"
        const trechosRef = ref(db, `Historias/${historiaId}/Trechos`);
        await push(trechosRef, {
            uid: currentUserUid,
            texto: inputTexto,
            palavra: palavraDaVez || ""
        });

        // Atualiza os dados principais da história
        const updateData = {
            Turno: isFinalizado ? null : nextTurnoUid,
            RodadaAtual: rodadaAtual,
            Finalizado: isFinalizado,
            PalavraSorteada: null // Limpa para o próximo sorteio
        };
        await update(ref(db, `Historias/${historiaId}`), updateData);

        // Reseta a interface local (o listener onValue cuidará de redesenhar o ecrã)
        document.getElementById('input-texto-jogador').value = '';
        document.getElementById('area-escrita').style.display = 'none';
        document.getElementById('btn-escreva-agora').style.display = 'block';
        
    } catch (e) {
        console.error("Erro ao enviar trecho:", e);
        mostrarAlerta("Erro ao salvar o texto.", "erro");
    }

    btnEnviar.disabled = false;
    btnEnviar.innerHTML = "Enviar meu Trecho";
});