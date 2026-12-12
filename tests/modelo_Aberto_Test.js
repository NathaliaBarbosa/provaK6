//http para fazer requests
//exportação nomeada
//k6 run test.js
import http from 'k6/http';
import { check } from 'k6';
import realizarLogin from '../helpers/requests/postLogin.js';
import cadastroDeProduto from '../helpers/requests/postProducts.js';
import { Trend } from 'k6/metrics';

//As env's são passadas no comando de execução: K6 run -e NomeDaEnv=URL NomeDoArquivo.js
//http://localhost:3000, no || se não passar no comando o link ele pega o link e insere na const
const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

const metricaListarProdutos = new Trend ('Get_listar_produto');
const metricaCadastroProduto = new Trend ('Post_cadastrar_produto');
const metricaListarProdutosWaiting = new Trend ('Get_listar_produto_waiting');
const metricaCadastroProdutoWaiting = new Trend ('Post_cadastrar_produto_waiting');

///exportando a constante optins com as propriedades vus e duration, faz parte da interface do K6 (da aplicação). 
//Interface de codigo
export const options = {

  scenarios: {
    //executor: logica que o grupo de usuários vai utilizar, no caso cada scenario é um grupo de usuário
    //quais grupos de usuários tenho: grupo_modelo_aberto
    //com modelo aberto não se usa o thinktime, aqui nesse tipo de teste só atrapalha
    grupo_modelo_aberto: {
      executor: 'constant-arrival-rate',
      duration: '20s',
      rate: 10,
      timeUnit: '1s',
      //quantidade de usuários pre alocados - para manter a taxa de 10/1 se tiver demorando mais tempo para responder vai
      //precisar de mais usuários
      //aqui aloca memoria antes do teste
      preAllocatedVUs: 5
    }
  },

  thresholds: {
    http_req_duration: ['avg<=400'],
    http_req_failed: ['rate<=0.01'],
  }
};

//o setup tem um return
//Aqui ele faz apenas uma vez essa request e com isso tem apenas um token
export function setup() {

  //get login
  let efetuarLogin = realizarLogin("admin@ecommerce.local", "123456");
  check(efetuarLogin, { "Validar retorno do post login com status 200": (res) => res.status === 200 });
  return efetuarLogin.json('token');

};

//o data trás a informação do token, ou seja todos os requests usam o mesmo token
//o K6 define que o retorno do setup é armazenado no parametro 'data'
export default function (data) {

  //GET Listar Produto
  let produtosListados = http.get(`${baseUrl}/products/1`);
  check(produtosListados, { "Validar retorno do get produtos com status 200": (res) => res.status === 200 });
  metricaListarProdutos.add(produtosListados.timings.duration);
  metricaListarProdutosWaiting.add(produtosListados.timings.waiting);

  //POST cadastrar produto
  let efetuarCadastroDeProduto = cadastroDeProduto(data);
  check(efetuarCadastroDeProduto, { "Validar retorno do post de cadastro de produto com status 201": (res) => res.status === 201 });
  metricaCadastroProduto.add(efetuarCadastroDeProduto.timings.duration);
  metricaCadastroProdutoWaiting.add(efetuarCadastroDeProduto.timings.waiting);
}