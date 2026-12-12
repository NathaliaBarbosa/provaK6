//http para fazer requests
//exportação nomeada
//k6 run test.js
import http from 'k6/http';
import { sleep, check } from 'k6';
import realizarLogin from '../helpers/requests/postLogin.js';
import cadastroDeProduto from '../helpers/requests/postProducts.js';
import { Trend } from 'k6/metrics';
//tem 4 tipos de metricas e precisamos importar a que queremos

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
    //quais grupos de usuários tenho: grupo_modelo_fechado; grupo_de_usuarios
    grupo_modelo_fechado: {
      executor: 'ramping-vus',
      stages: [
        { duration: '5s', target: 10 },
        { duration: '5s', target: 5 },
        { duration: '3s', target: 15 },
        { duration: '15s', target: 15 },
        { duration: '6s', target: 0 },
      ],
    },
    grupo_de_usuarios: {
      executor: 'constant-vus',
      vus: 10,
      duration: '50s',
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
  sleep(5);

  //POST cadastrar produto
  let efetuarCadastroDeProduto = cadastroDeProduto(data);
  check(efetuarCadastroDeProduto, { "Validar retorno do post de cadastro de produto com status 201": (res) => res.status === 201 });
  
  metricaCadastroProduto.add(efetuarCadastroDeProduto.timings.duration);
  metricaCadastroProdutoWaiting.add(efetuarCadastroDeProduto.timings.waiting);
  sleep(2);
}




