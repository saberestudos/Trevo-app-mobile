// Cliente que conversa com o backend do TREVO (FastAPI).
// Todos os services usam esta classe para fazer os pedidos HTTP.
import { lerDados, salvarDados } from '../utils/armazenamento';

// Endereço do backend. No navegador (expo start --web) é o localhost.
// No celular com Expo Go, troque pelo IPv4 do computador (ex.: http://192.168.0.10:8000).
const URL_BASE = 'http://localhost:8000';
const CHAVE_TOKEN = 'trevo:token';

// O backend devolve o erro em "detail": às vezes um texto,
// às vezes uma lista (quando um campo vem no formato errado).
function mensagemDoErro(dados) {
  const detalhe = dados?.detail;
  if (typeof detalhe === 'string') return detalhe;
  if (Array.isArray(detalhe) && detalhe.length > 0) return detalhe[0].msg;
  return 'Algo deu errado. Tente novamente.';
}

class ClienteApi {
  // O "crachá" que o backend entrega no login. Fica guardado para não sumir ao recarregar.
  token = lerDados(CHAVE_TOKEN, null);

  guardarToken(token) {
    this.token = token;
    salvarDados(CHAVE_TOKEN, token);
  }

  async enviar(metodo, caminho, corpo) {
    let resposta;
    try {
      resposta = await fetch(`${URL_BASE}${caminho}`, {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          ...(this.token && { Authorization: `Bearer ${this.token}` }),
        },
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
    } catch {
      throw new Error('Não foi possível conectar ao servidor.');
    }

    const dados = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      throw new Error(mensagemDoErro(dados));
    }
    return dados;
  }
}

export default new ClienteApi();
