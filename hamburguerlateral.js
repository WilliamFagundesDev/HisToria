// Importando o Firebase
import { auth, db } from './firebase.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { ref, get } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// Template HTML do Menu Lateral
const htmlDoMenu = `
    <div id="overlay-menu" class="overlay"></div>
    <aside id="sidebar-menu" class="sidebar">
        <div class="perfil-menu">
            <img id="foto-usuario-menu" src="Avatar/Avatar1.png" alt="Perfil">
            <h3 id="nome-usuario-menu">Carregando...</h3>
        </div>
        <nav class="sidebar-nav">
            <a href="home.html">🏠 Início</a>
            <a href="#">⚔️ Personagens</a>
            <a href="#">🏆 Ranking Global</a>
            <a href="#">⚙️ Configurações</a>
        </nav>
        <button id="btn-sair-menu" class="btn-sair">Sair do Jogo</button>
    </aside>
`;

function inicializarMenu() {
    // 1. Injeta o HTML dentro da div #menu-container na página atual
    const container = document.getElementById('menu-container');
    if (container) {
        container.innerHTML = htmlDoMenu;
    } else {
        console.warn("Aviso: Contêiner '#menu-container' não encontrado nesta página.");
        return; // Sai da função se a página não tiver menu
    }

    // 2. Mapear os elementos recém-criados
    const sidebar = document.getElementById('sidebar-menu');
    const overlay = document.getElementById('overlay-menu');
    const btnMenu = document.getElementById('btn-menu'); // Este botão fica na Home
    const btnSair = document.getElementById('btn-sair-menu');
    const nomeUsuarioEl = document.getElementById('nome-usuario-menu');
    const fotoUsuarioEl = document.getElementById('foto-usuario-menu');

    // 3. Lógica de Abrir e Fechar o Menu
    if (btnMenu) {
        btnMenu.addEventListener('click', () => {
            sidebar.classList.add('open');
            overlay.classList.add('active');
        });
    }

    if (overlay) {
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }

    // 4. Verificar se o usuário está logado e buscar os dados dele
    onAuthStateChanged(auth, (user) => {
        if (user) {
            // Se logado, busca o Nome e a Foto no banco de dados usando o UID
            const userRef = ref(db, 'usuarios/' + user.uid);
            
            get(userRef).then((snapshot) => {
                if (snapshot.exists()) {
                    const dados = snapshot.val();
                    nomeUsuarioEl.innerText = `Olá, ${dados.nome}!`;
                    fotoUsuarioEl.src = dados.fotoPerfil; 
                } else {
                    nomeUsuarioEl.innerText = "Olá, Jogador!";
                }
            }).catch((error) => {
                console.error("Erro ao buscar dados do perfil:", error);
                nomeUsuarioEl.innerText = "Olá!";
            });
        } else {
            // Se não estiver logado, bloqueia a página e manda pro login!
            window.location.href = "index.html";
        }
    });

    // 5. Lógica de Sair (Logout)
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

// Executa o script assim que a página terminar de carregar
document.addEventListener('DOMContentLoaded', inicializarMenu);