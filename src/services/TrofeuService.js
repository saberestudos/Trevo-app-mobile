// Serviço da coleção de troféus (RF 08).
// Quais troféus foram conquistados vem do backend (rota /gamification/trophies).
// A tela tem 12 espaços, como no protótipo: os troféus do backend ocupam os
// primeiros espaços e os que sobram aparecem bloqueados.
import ClienteApi from '../api/ClienteApi';
import Trofeu from '../models/Trofeu';
import { trofeusMock } from '../mocks/trofeus';

class TrofeuService {
  async listar() {
    let doBackend = [];
    try {
      doBackend = await ClienteApi.enviar('GET', '/gamification/trophies');
    } catch {
      // Sem servidor, mostra todos bloqueados.
    }

    // O desenho (taça, estrela ou louros) continua o do mock, na mesma ordem.
    return trofeusMock.map(
      (espaco, posicao) =>
        new Trofeu({
          id: espaco.id,
          tipo: espaco.tipo,
          conquistado: Boolean(doBackend[posicao]?.unlocked),
        }),
    );
  }
}

export default new TrofeuService();
