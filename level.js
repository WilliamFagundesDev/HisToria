// Importando o Firebase
import { db } from './firebase.js';
import { ref, get, update, onValue } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// ==========================================
// SISTEMA DE LEVEL E XP
// O "cérebro" das progressões de nível do seu jogo
// ==========================================

export function calcularXPProximoNivel(nivelAtual) {
    return nivelAtual * 100;
}

// 1. FUNÇÃO DE MONITORAMENTO (Background)
// Fica a ouvir o Firebase. Se você colocar 200 de XP manualmente no console,
// esta função deteta a anomalia, processa a matemática e atualiza o Firebase!
export function iniciarSistemaDeLevel(uid) {
    const userRef = ref(db, `usuarios/${uid}`);
    
    onValue(userRef, async (snapshot) => {
        if (snapshot.exists()) {
            const dados = snapshot.val();
            let xpAtual = dados.xp || 0;
            let nivelAtual = dados.level || 1;
            let xpNecessario = calcularXPProximoNivel(nivelAtual);

            // O level.js identifica que o XP estourou o limite e atua
            if (xpAtual >= xpNecessario) {
                let subiuDeNivel = false;
                
                while (xpAtual >= xpNecessario) {
                    xpAtual -= xpNecessario; 
                    nivelAtual++;
                    xpNecessario = calcularXPProximoNivel(nivelAtual);
                    subiuDeNivel = true;
                }

                // O próprio level.js se encarrega de ir na base de dados corrigir os valores
                await update(userRef, {
                    xp: xpAtual,
                    level: nivelAtual
                });

                if (subiuDeNivel) {
                    console.log(`Level Up efetuado pelo level.js! Novo Nível: ${nivelAtual}`);
                    // Dispara evento global para que futuras animações possam ser ativadas
                    document.dispatchEvent(new CustomEvent('levelUp', { detail: { novoNivel: nivelAtual } }));
                }
            }
        }
    });
}

// 2. FUNÇÃO MANUAL (Para ser usada ao terminar partidas/batalhas no futuro)
export async function ganharXP(uid, quantidadeXP) {
    const userRef = ref(db, `usuarios/${uid}`);
    
    try {
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
            const dados = snapshot.val();
            let xpAtual = dados.xp || 0;
            
            // Apenas adiciona o XP bruto na base. O "iniciarSistemaDeLevel" irá detetar a mudança
            // e processar o level up automaticamente graças ao onValue!
            await update(userRef, {
                xp: xpAtual + quantidadeXP
            });
        }
    } catch (error) {
        console.error("Erro ao dar XP:", error);
    }
}