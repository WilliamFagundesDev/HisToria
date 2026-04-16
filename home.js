// ==========================================
// LÓGICA EXCLUSIVA DA TELA HOME (DASHBOARD)
// ==========================================

// Função para reutilizar o sistema de alertas já existente
function mostrarAlerta(mensagem, tipo = 'erro') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    
    // Ícone de construção (🚧) para a mensagem de "em breve"
    const icone = tipo === 'sucesso' ? '🚧' : '⚠️';

    toast.innerHTML = `
        <span class="icone">${icone}</span>
        <span class="mensagem">${mensagem}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fadeOutRight 0.4s ease forwards';
        setTimeout(() => {
            toast.remove();
        }, 400); 
    }, 4000);
}

// Aguarda o documento HTML carregar totalmente antes de associar os eventos
document.addEventListener('DOMContentLoaded', () => {
    
    const btnCampanha = document.getElementById('btn-campanha');
    const btnArena = document.getElementById('btn-arena');
    const btnRanking = document.getElementById('btn-ranking');

    // Botão Modo Campanha
    if (btnCampanha) {
        btnCampanha.addEventListener('click', () => {
            // No futuro, mude para: window.location.href = 'campanha.html';
            mostrarAlerta("O Modo Campanha será liberado na próxima atualização!", "sucesso");
        });
    }

    // Botão Arena Multiplayer
    if (btnArena) {
        btnArena.addEventListener('click', () => {
            // No futuro, mude para: window.location.href = 'arena.html';
            mostrarAlerta("A Arena Multiplayer ainda está em construção!", "sucesso");
        });
    }

    // Botão Ranking (Este já vai redirecionar porque a página existe!)
    if (btnRanking) {
        btnRanking.addEventListener('click', () => {
            window.location.href = 'ranking.html';
        });
    }

});