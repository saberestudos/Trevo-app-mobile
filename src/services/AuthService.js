// Serviço de autenticação do TREVO.
// Login e cadastro já falam com o backend (rotas /auth).
// A recuperação de senha ainda é simulada: no backend, o código e a senha nova
// vão juntos no mesmo pedido, e as telas atuais separam esses passos.
import ClienteApi from '../api/ClienteApi';
import Usuario from '../models/Usuario';
import { CODIGO_RECUPERACAO_MOCK } from '../mocks/recuperacaoSenha';

const TEMPO_DE_RESPOSTA_SIMULADO = 800;

// Simula a espera de uma resposta do servidor (só na recuperação de senha).
function simularRequisicao(executar) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(executar());
      } catch (erro) {
        reject(erro);
      }
    }, TEMPO_DE_RESPOSTA_SIMULADO);
  });
}

function normalizar(texto) {
  return texto.trim().toLowerCase();
}

// Converte o usuário que vem do backend (em inglês) para o nosso model.
function paraUsuario(dados) {
  return new Usuario({
    id: dados.id,
    nome: dados.name,
    email: dados.email,
    nomeUsuario: null,
  });
}

class AuthService {
  // O backend confere e-mail e senha e devolve o token (o "crachá") e o usuário.
  async login(identificador, senha) {
    const dados = await ClienteApi.enviar('POST', '/auth/login', {
      email: normalizar(identificador),
      password: senha,
    });

    ClienteApi.guardarToken(dados.access_token);
    return paraUsuario(dados.user);
  }

  // O backend só cria a conta; depois entramos com ela para receber o token.
  async cadastrar(identificador, senha) {
    const email = normalizar(identificador);

    await ClienteApi.enviar('POST', '/auth/register', {
      name: email.split('@')[0],
      email,
      password: senha,
    });

    return this.login(email, senha);
  }

  sair() {
    ClienteApi.guardarToken(null);
  }

  // Qualquer e-mail @gmail.com recebe o código (simulado).
  enviarCodigoRecuperacao() {
    return simularRequisicao(() => {});
  }

  verificarCodigo(codigo) {
    return simularRequisicao(() => {
      if (codigo !== CODIGO_RECUPERACAO_MOCK) {
        throw new Error('Código inválido.');
      }
    });
  }
}

export default new AuthService();
