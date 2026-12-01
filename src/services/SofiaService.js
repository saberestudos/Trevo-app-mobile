// Serviço da Sofia.
// Na maior parte da conversa, ela responde por palavras-chave (catálogo respostasSofia).
// Quando a pessoa fala de vontade de apostar, ela faz um check-in de 3 perguntas
// e manda as respostas para a IA do backend (rotas /sofia), que calcula o risco
// e sugere o que fazer. Depois, pergunta se ajudou: isso ensina a IA.
import ClienteApi from '../api/ClienteApi';
import {
  AGRADECER_AJUDOU,
  AGRADECER_NAO_AJUDOU,
  CHECKIN_CANCELADO,
  INICIO_CHECKIN,
  NOMES_RISCO,
  PALAVRAS_CANCELAR,
  PERGUNTA_FEEDBACK,
  PERGUNTA_GATILHO,
  PERGUNTA_HUMOR,
  REPETIR_HUMOR,
  REPETIR_VONTADE,
  SEM_CONEXAO,
} from '../catalogos/checkinSofia';
import { ASSUNTOS, RESPOSTA_PADRAO } from '../catalogos/respostasSofia';

const TEMPO_DIGITANDO = 900;
const MAXIMO_ALERTAS = 2;
const TAMANHO_MAXIMO_GATILHO = 120;

// Etapas do check-in. "null" quer dizer conversa livre.
const ETAPAS = {
  VONTADE: 'vontade',
  HUMOR: 'humor',
  GATILHO: 'gatilho',
  FEEDBACK: 'feedback',
};

// Tira acentos e deixa tudo minúsculo, para "Orçamento" e "orcamento" contarem igual.
function normalizar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function separarPalavras(mensagem) {
  const texto = ` ${normalizar(mensagem).replace(/[^a-z0-9 ]/g, ' ')} `;
  return { texto, palavras: texto.split(/\s+/).filter(Boolean) };
}

// Uma palavra-chave conta se aparecer como palavra inteira na mensagem
// (assim "oi" não conta dentro de "foi"). Palavras longas também contam
// pelo começo: "aposta" conta em "apostando".
function temPalavra(palavras, texto, chave) {
  const alvo = normalizar(chave);
  if (alvo.includes(' ')) return texto.includes(` ${alvo} `);
  return palavras.some(
    (palavra) =>
      palavra === alvo || (alvo.length >= 5 && palavra.startsWith(alvo)),
  );
}

// Conta quantas palavras-chave de cada assunto aparecem e fica com o maior.
function escolherAssunto(mensagem) {
  const { texto, palavras } = separarPalavras(mensagem);
  let melhor = null;
  let maiorPontuacao = 0;

  ASSUNTOS.forEach((assunto) => {
    const pontuacao = assunto.palavras.filter((chave) =>
      temPalavra(palavras, texto, chave),
    ).length;
    if (pontuacao > maiorPontuacao) {
      melhor = assunto;
      maiorPontuacao = pontuacao;
    }
  });

  return melhor;
}

export function escolherResposta(mensagem) {
  return escolherAssunto(mensagem)?.resposta ?? RESPOSTA_PADRAO;
}

// Primeiro número inteiro da mensagem, se estiver entre mínimo e máximo.
function lerNumero(mensagem, minimo, maximo) {
  const encontrado = mensagem.match(/\d+/);
  if (!encontrado) return null;
  const numero = Number(encontrado[0]);
  return numero >= minimo && numero <= maximo ? numero : null;
}

// true para "sim", false para "não", null se não der para saber.
function lerSimOuNao(mensagem) {
  const { palavras } = separarPalavras(mensagem);
  if (palavras.some((p) => ['nao', 'n', 'nem'].includes(p))) return false;
  if (palavras.some((p) => ['sim', 's', 'ajudou', 'claro'].includes(p))) {
    return true;
  }
  return null;
}

// Monta as mensagens da Sofia a partir do que a IA respondeu.
function mensagensDaAvaliacao(avaliacao) {
  const mensagens = [
    `Pelo que você me contou, seu risco agora está ${NOMES_RISCO[avaliacao.risk_level]} (${avaliacao.risk_score} de 100).`,
    avaliacao.recommended_action,
  ];

  avaliacao.alerts
    .slice(0, MAXIMO_ALERTAS)
    .forEach((alerta) => mensagens.push(`${alerta.title}: ${alerta.message}`));

  if (avaliacao.recommended_missions.length > 0) {
    const lista = avaliacao.recommended_missions
      .map((missao) => `• ${missao.title}`)
      .join('\n');
    mensagens.push(`Missões que podem te ajudar agora:\n${lista}`);
  }

  mensagens.push(PERGUNTA_FEEDBACK);
  return mensagens;
}

// Espera pelo menos o tempo de "digitando", para a resposta não aparecer seca.
function esperar(inicio) {
  const restante = TEMPO_DIGITANDO - (Date.now() - inicio);
  return new Promise((resolve) => setTimeout(resolve, Math.max(restante, 0)));
}

class SofiaService {
  constructor() {
    this.reiniciar();
  }

  reiniciar() {
    this.etapa = null;
    this.checkin = {};
    this.avaliacaoId = null;
  }

  // Devolve uma lista de mensagens da Sofia (uma ou mais).
  async responder(mensagem) {
    const inicio = Date.now();
    const respostas = await this.decidir(mensagem);
    await esperar(inicio);
    return respostas;
  }

  async decidir(mensagem) {
    const { palavras } = separarPalavras(mensagem);
    if (this.etapa && palavras.some((p) => PALAVRAS_CANCELAR.includes(p))) {
      this.reiniciar();
      return [CHECKIN_CANCELADO];
    }

    switch (this.etapa) {
      case ETAPAS.VONTADE:
        return this.receberVontade(mensagem);
      case ETAPAS.HUMOR:
        return this.receberHumor(mensagem);
      case ETAPAS.GATILHO:
        return this.avaliarRisco(mensagem);
      case ETAPAS.FEEDBACK:
        return this.receberFeedback(mensagem);
      default:
        return this.conversaLivre(mensagem);
    }
  }

  conversaLivre(mensagem) {
    const assunto = escolherAssunto(mensagem);
    if (assunto?.id === 'vontade') {
      this.etapa = ETAPAS.VONTADE;
      return INICIO_CHECKIN;
    }
    return [assunto?.resposta ?? RESPOSTA_PADRAO];
  }

  receberVontade(mensagem) {
    const vontade = lerNumero(mensagem, 0, 10);
    if (vontade === null) return [REPETIR_VONTADE];
    this.checkin.vontade = vontade;
    this.etapa = ETAPAS.HUMOR;
    return [PERGUNTA_HUMOR];
  }

  receberHumor(mensagem) {
    const humor = lerNumero(mensagem, 1, 5);
    if (humor === null) return [REPETIR_HUMOR];
    this.checkin.humor = humor;
    this.etapa = ETAPAS.GATILHO;
    return [PERGUNTA_GATILHO];
  }

  // Manda as 3 respostas para a IA do backend.
  async avaliarRisco(gatilho) {
    try {
      const avaliacao = await ClienteApi.enviar(
        'POST',
        '/sofia/risk-assessment',
        {
          craving_intensity: this.checkin.vontade,
          mood_score: this.checkin.humor,
          trigger_context: gatilho.trim().slice(0, TAMANHO_MAXIMO_GATILHO),
        },
      );
      this.avaliacaoId = avaliacao.id;
      this.etapa = ETAPAS.FEEDBACK;
      return mensagensDaAvaliacao(avaliacao);
    } catch {
      this.reiniciar();
      return [SEM_CONEXAO, escolherResposta('vontade')];
    }
  }

  // "Ajudou?": a IA usa essa resposta para ajustar as próximas sugestões.
  async receberFeedback(mensagem) {
    const ajudou = lerSimOuNao(mensagem);
    if (ajudou === null) {
      this.reiniciar();
      return this.conversaLivre(mensagem);
    }

    const avaliacaoId = this.avaliacaoId;
    this.reiniciar();
    try {
      await ClienteApi.enviar(
        'POST',
        `/sofia/risk-assessments/${avaliacaoId}/feedback`,
        { helped: ajudou },
      );
    } catch {
      // Se o feedback não chegar, a conversa segue normalmente.
    }
    return [ajudou ? AGRADECER_AJUDOU : AGRADECER_NAO_AJUDOU];
  }
}

export default new SofiaService();
