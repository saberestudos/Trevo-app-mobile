// Serviço do onboarding (RF 04).
// O backend recebe quantos dias por semana a pessoa apostava e começa
// a contar os dias sem apostar a partir de agora (rota /tracking/onboarding).
// Horários e vezes por dia ainda não têm lugar no backend: ficam só na memória.
import ClienteApi from '../api/ClienteApi';
import RespostaOnboarding from '../models/RespostaOnboarding';

class OnboardingService {
  constructor() {
    this.respostas = [];
  }

  async salvar(dados) {
    const resposta = new RespostaOnboarding(dados);

    await ClienteApi.enviar('POST', '/tracking/onboarding', {
      weekly_bet_days_initial: resposta.diasDaSemana.length,
    });

    this.respostas.push(resposta);
    return resposta;
  }
}

export default new OnboardingService();
