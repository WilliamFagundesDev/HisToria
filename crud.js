// Importando a instância do firebase.js
import { auth, db } from './firebase.js';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { ref, set } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// ==========================================
// SISTEMA DE ALERTAS PERSONALIZADOS
// ==========================================
function mostrarAlerta(mensagem, tipo = 'erro') {
    // Verifica se o container já existe, se não, cria no corpo do site
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    // Cria a notificação
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;

    // Define o ícone baseado no tipo
    const icone = tipo === 'sucesso' ? '✨' : '⚠️';

    toast.innerHTML = `
        <span class="icone">${icone}</span>
        <span class="mensagem">${mensagem}</span>
    `;

    // Adiciona na tela
    container.appendChild(toast);

    // Remove automaticamente após 4 segundos
    setTimeout(() => {
        toast.style.animation = 'fadeOutRight 0.4s ease forwards';
        setTimeout(() => {
            toast.remove();
        }, 400); // Tempo para a animação de saída terminar
    }, 4000);
}

// Tradutor de erros do Firebase para Português
function traduzirErroFirebase(codigoErro) {
    switch (codigoErro) {
        case 'auth/invalid-email':
            return 'O endereço de e-mail é inválido.';
        case 'auth/user-disabled':
            return 'Esta conta foi desativada pelo administrador.';
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
            return 'E-mail ou senha incorretos.';
        case 'auth/email-already-in-use':
            return 'Este e-mail já está cadastrado em outra conta.';
        case 'auth/weak-password':
            return 'A senha é muito fraca. Use pelo menos 6 caracteres.';
        case 'auth/network-request-failed':
            return 'Erro de conexão. Verifique sua internet.';
        default:
            return 'Ocorreu um erro inesperado. Tente novamente mais tarde.';
    }
}

// ==========================================
// LÓGICA DE AUTO-DESCOBERTA DE AVATARES
// ==========================================
function carregarAvataresAutomaticamente() {
    const container = document.getElementById('avatar-container');
    if (!container) return;

    let index = 1;
    let primeiroAvatarCarregado = false; // Flag para limpar o loader

    function tentarCarregarImagem() {
        const imgUrl = `Avatar/Avatar${index}.png`;
        const img = new Image();

        img.onload = function () {
            // Assim que a primeira imagem carregar com sucesso, limpa o Loader!
            if (!primeiroAvatarCarregado) {
                container.innerHTML = '';
                primeiroAvatarCarregado = true;
            }

            const label = document.createElement('label');
            const isChecked = index === 1 ? 'checked' : '';

            label.innerHTML = `
                <input type="radio" name="avatar" value="${imgUrl}" ${isChecked}>
                <img src="${imgUrl}" alt="Avatar ${index}">
            `;

            container.appendChild(label);
            index++;
            tentarCarregarImagem();
        };

        img.onerror = function () {
            if (index === 1 && !primeiroAvatarCarregado) {
                container.innerHTML = '<p style="color: #ff4d4d; font-size: 12px;">Nenhum avatar encontrado na pasta "Avatar".</p>';
            }
        };

        img.src = imgUrl;
    }

    tentarCarregarImagem();
}

carregarAvataresAutomaticamente();

// ==========================================
// LÓGICA DA TELA DE LOGIN (index.html)
// ==========================================
const loginForm = document.getElementById('loginForm');

if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value;
        const senha = document.getElementById('senha').value;
        const btnLogin = document.getElementById('btn-login');

        // Ativa o Loading no Botão
        btnLogin.innerHTML = '<div class="loader loader-btn"></div> Entrando...';
        btnLogin.disabled = true;

        signInWithEmailAndPassword(auth, email, senha)
            .then((userCredential) => {
                mostrarAlerta("Login realizado com sucesso! Preparando o jogo...", "sucesso");

                setTimeout(() => {
                    window.location.href = "home.html";
                }, 1500);
            })
            .catch((error) => {
                mostrarAlerta(traduzirErroFirebase(error.code), "erro");
                btnLogin.innerText = "Acessar"; // Retira o Loading
                btnLogin.disabled = false;
            });
    });
}

// ==========================================
// LÓGICA DA TELA DE CADASTRO (cadastro.html)
// ==========================================
const cadastroForm = document.getElementById('cadastroForm');

if (cadastroForm) {
    cadastroForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const nome = document.getElementById('nome').value;
        const email = document.getElementById('email').value;
        const senha = document.getElementById('senha').value;
        const confirmaSenha = document.getElementById('confirmaSenha').value;
        const btnCadastrar = document.getElementById('btn-cadastrar');

        const avatarSelecionadoInput = document.querySelector('input[name="avatar"]:checked');

        if (!avatarSelecionadoInput) {
            mostrarAlerta("Por favor, espere os avatares carregarem e selecione um!", "erro");
            return;
        }

        const avatarSelecionado = avatarSelecionadoInput.value;

        if (senha !== confirmaSenha) {
            mostrarAlerta("As senhas digitadas não coincidem!", "erro");
            return;
        }

        // Ativa o Loading no Botão
        btnCadastrar.innerHTML = '<div class="loader loader-btn"></div> Registrando...';
        btnCadastrar.disabled = true;

        createUserWithEmailAndPassword(auth, email, senha)
            .then((userCredential) => {
                const user = userCredential.user;

                set(ref(db, 'usuarios/' + user.uid), {
                    nome: nome,
                    email: email,
                    fotoPerfil: avatarSelecionado,
                    dataCadastro: new Date().toISOString(),
                    level: 1,
                    xp: 0
                }).then(() => {
                    mostrarAlerta("Conta criada com sucesso! Bem-vindo(a)!", "sucesso");

                    // Redireciona para o login após 2 segundos para o usuário ler a mensagem
                    setTimeout(() => {
                        window.location.href = "index.html";
                    }, 2000);

                }).catch((error) => {
                    mostrarAlerta("Sua conta foi criada, mas ocorreu um erro ao salvar o perfil.", "erro");
                    btnCadastrar.innerText = "Registrar e Jogar"; // Retira o Loading
                    btnCadastrar.disabled = false;
                });
            })
            .catch((error) => {
                mostrarAlerta(traduzirErroFirebase(error.code), "erro");
                btnCadastrar.innerText = "Registrar e Jogar"; // Retira o Loading
                btnCadastrar.disabled = false;
            });
    });
}