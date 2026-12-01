// Textos do check-in da Sofia com a IA do backend.
// Quando a pessoa fala de vontade de apostar, a Sofia faz 3 perguntas
// (vontade, humor e gatilho), manda para a IA e mostra o resultado.

export const INICIO_CHECKIN = [
  'Obrigada por me contar, isso já é um passo importante. Vou te fazer 3 perguntas rápidas pra entender o seu momento.',
  'De 0 a 10, quanta vontade de apostar você está sentindo agora?',
];

export const PERGUNTA_HUMOR =
  'E o seu humor agora, de 1 a 5? (1 é muito mal e 5 é muito bem)';

export const PERGUNTA_GATILHO =
  'O que fez você sentir essa vontade? Pode ser uma propaganda, uma briga, tédio, falta de dinheiro...';

export const REPETIR_VONTADE = 'Me responde só com um número de 0 a 10, tá?';
export const REPETIR_HUMOR = 'Me responde só com um número de 1 a 5, tá?';

export const PERGUNTA_FEEDBACK = 'Isso te ajudou? Responde com sim ou não.';
export const AGRADECER_AJUDOU =
  'Que bom! Vou lembrar do que funcionou pra você. Estou aqui sempre que precisar.';
export const AGRADECER_NAO_AJUDOU =
  'Obrigada por ser sincero(a). Vou ajustar as próximas sugestões pra você. Se a vontade continuar forte, fala com alguém de confiança ou liga para o CVV no 188.';

export const CHECKIN_CANCELADO =
  'Tudo bem, paramos por aqui. Quando quiser, é só me chamar.';
export const PALAVRAS_CANCELAR = ['cancelar', 'parar', 'sair'];

export const SEM_CONEXAO =
  'Não consegui falar com a minha parte inteligente agora (o servidor pode estar desligado ou você não entrou com a sua conta). Mas posso te ajudar mesmo assim:';

export const NOMES_RISCO = {
  low: 'BAIXO',
  moderate: 'MODERADO',
  high: 'ALTO',
  critical: 'CRÍTICO',
};
