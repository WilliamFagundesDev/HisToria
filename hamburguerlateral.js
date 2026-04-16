// Importando o Firebase e o sistema de Level
import { auth, db } from './firebase.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";
// Agora importamos a inicialização do cérebro do Level
import { calcularXPProximoNivel, iniciarSistemaDeLevel } from './level.js';

// Template HTML do Menu Lateral
// ATUALIZAÇÃO: Inseri o mini-loader no lugar do texto cru "Carregando..."
const htmlDoMenu = `
    <div id="overlay-menu" class="overlay"></div>
    <aside id="sidebar-menu" class="sidebar">
        <button id="btn-fechar-menu" class="close-sidebar">✖</button>
        <div class="perfil-menu">
            <div class="avatar-container">
                <img id="foto-usuario-menu" src="Avatar/Avatar1.png" alt="Perfil">
            </div>
            <h3 id="nome-usuario-menu"><div class="loader loader-btn"></div></h3>
            <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-bottom: 12px;">
                <div class="status-badge"><span class="dot"></span> Online</div>
                <div class="status-badge" style="color: #00d2ff; border-color: rgba(0, 210, 255, 0.2); background: rgba(0, 210, 255, 0.1);" id="level-badge">Lvl --</div>
            </div>
            
            <!-- Barra de Progresso de XP -->
            <div class="xp-container" style="width: 85%; margin: 0 auto; background: rgba(0,0,0,0.4); border-radius: 8px; border: 1px solid rgba(255,255,255,0.05); overflow: hidden; position: relative; height: 18px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.5);">
                <div id="xp-bar-fill" style="width: 0%; height: 100%; background: linear-gradient(90deg, #00d2ff, #3a7bd5); transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 0 10px rgba(0, 210, 255, 0.5);"></div>
                <span id="xp-text" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 11px; color: #fff; font-weight: bold; text-shadow: 1px 1px 3px rgba(0,0,0,0.8); white-space: nowrap; pointer-events: none;">0 / 100 XP</span>
            </div>

        </div>
        <nav class="sidebar-nav">
            <a href="home.html"><span class="icon">🏠</span> Início</a>
            <a href="novahistoria.html"><span class="icon">➕</span> Nova HisTória</a>
            <a href="suashistorias.html"><span class="icon">🧙</span> Suas HisTórias</a>
            <a href="amigos.html"><span class="icon">👥</span> Amigos</a>
            <a href="ranking.html"><span class="icon">🏆</span> Ranking Global</a>
            <a href="#"><span class="icon">⚙️</span> Configurações</a>
        </nav>
        <div class="sidebar-footer">
            <button id="btn-sair-menu" class="btn-sair">
                <span class="icon">🚪</span> Sair do Jogo
            </button>
        </div>
    </aside>
`;

function inicializarMenu() {
    const container = document.getElementById('menu-container');
    if (container) {
        container.innerHTML = htmlDoMenu;
    } else {
        console.warn("Aviso: Contêiner '#menu-container' não encontrado nesta página.");
        return;
    }

    const sidebar = document.getElementById('sidebar-menu');
    const overlay = document.getElementById('overlay-menu');
    const btnMenu = document.getElementById('btn-menu'); 
    const btnFechar = document.getElementById('btn-fechar-menu');
    const btnSair = document.getElementById('btn-sair-menu');
    
    const nomeUsuarioEl = document.getElementById('nome-usuario-menu');
    const fotoUsuarioEl = document.getElementById('foto-usuario-menu');
    const xpBarFillEl = document.getElementById('xp-bar-fill');
    const xpTextEl = document.getElementById('xp-text');
    
    const boasVindasEl = document.getElementById('texto-boas-vindas');
    const avatarMiniEl = document.getElementById('avatar-mini');

    const abrirMenu = () => {
        sidebar.classList.add('open');
        overlay.classList.add('active');
    };

    const fecharMenu = () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
    };

    if (btnMenu) btnMenu.addEventListener('click', abrirMenu);
    if (btnFechar) btnFechar.addEventListener('click', fecharMenu);
    if (overlay) overlay.addEventListener('click', fecharMenu);

    onAuthStateChanged(auth, (user) => {
        if (user) {
            // Delega a inteligência do processamento de níveis totalmente para o level.js
            iniciarSistemaDeLevel(user.uid);

            // O menu passa a ser 100% focado em mostrar a Interface (UI), como deve ser
            const userRef = ref(db, 'usuarios/' + user.uid);
            
            onValue(userRef, (snapshot) => {
                if (snapshot.exists()) {
                    const dados = snapshot.val();
                    const nivelAtual = dados.level || 1;
                    const xpAtual = dados.xp || 0;
                    const xpNecessario = calcularXPProximoNivel(nivelAtual);
                    
                    // Atualiza Dados na Interface
                    nomeUsuarioEl.innerText = `Olá, ${dados.nome}!`;
                    fotoUsuarioEl.src = dados.fotoPerfil; 
                    
                    const levelBadgeEl = document.getElementById('level-badge');
                    if (levelBadgeEl) {
                        levelBadgeEl.innerText = `Lvl ${nivelAtual}`;
                    }

                    if (xpBarFillEl && xpTextEl) {
                        const porcentagemXP = Math.min((xpAtual / xpNecessario) * 100, 100);
                        
                        setTimeout(() => {
                            xpBarFillEl.style.width = `${porcentagemXP}%`;
                        }, 50);
                        
                        xpTextEl.innerText = `${xpAtual} / ${xpNecessario} XP`;
                    }
                    
                    if (boasVindasEl) boasVindasEl.innerText = `Bem-vindo(a), ${dados.nome}!`;
                    if (avatarMiniEl) avatarMiniEl.src = dados.fotoPerfil;

                } else {
                    nomeUsuarioEl.innerText = "Olá, Jogador!";
                }
            }, (error) => {
                console.error("Erro ao escutar dados do perfil:", error);
                nomeUsuarioEl.innerText = "Olá!";
            });
        } else {
            window.location.href = "index.html";
        }
    });

    if (btnSair) {
        btnSair.addEventListener('click', () => {
            signOut(auth).then(() => {
                window.location.href = "index.html";
            }).catch((error) => {
                console.error("Erro ao fazer logout:", error);
            });
        });
    }
}

document.addEventListener('DOMContentLoaded', inicializarMenu);