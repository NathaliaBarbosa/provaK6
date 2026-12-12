# Projeto Final — Testes de Performance com K6 (`provaK6`)

Projeto de testes de performance desenvolvido com **K6** para validar o comportamento, a vazão (throughput) e a latência da API de eCommerce (`commerce_performance_lab_api`), contemplando cenários de carga em **modelo fechado** e **modelo aberto**.

---

## Pré-requisitos e Configuração de Dependências

1. **API de eCommerce (`commerce_performance_lab_api`)**:
   -https://github.com/tiagotaq/ecommerce_performance_lab_api.git
   - Clone e inicialize a API alvo localmente (padrão em `http://localhost:3000`):
     ```bash
     git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
     ```
     cd ecommerce_performance_lab_api
     npm install
     npm start
2. **K6**:
   - Instale o [Grafana K6](https://k6.io/docs/get-started/installation/) (v0.50+ suporta resolução automática de extensões).

---

## Configuração da Variável de Ambiente (`BASE_URL`)

Todos os arquivos de requisição e teste leem a URL base dinamicamente por meio da expressão:
```javascript
const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';
```
- **Valor padrão**: Caso nenhuma variável seja informada no comando de execução K6 run no terminar, os testes apontam automaticamente para `http://localhost:3000`.
- **Execução em outro ambiente/porta**: Passe a flag `-e BASE_URL=<URL_DESEJADA>` no comando de execução:
  ```bash
  k6 run -e BASE_URL=http://localhost:3000 test.js
  ```

---

## Como Executar os Testes

Acesse a pasta `tests/` do projeto antes de rodar os comandos abaixo (para manter os caminhos relativos de importação e da massa de dados):

```bash
cd tests
```

### 1. Executar o Cenário de Modelo Fechado (`test.js`)
Simula usuários virtuais concorrentes (`ramping-vus` e `constant-vus`) com pausas de interação (`sleep`):
```bash
k6 run test.js
```

### 2. Executar o Cenário de Modelo Aberto (`modelo_Aberto_Test.js`)
Simula uma taxa fixa de chegada de requisições por segundo (`constant-arrival-rate`), independente do tempo de resposta da API:
```bash
k6 run modelo_Aberto_Test.js
```

### 3. Executar Gerando o Relatório HTML (Web Dashboard)
## Como executar o dashboard

Os comandos abaixo devem ser utilizados no git bash, caso pretenda utilizar no cmd do windows por exemplo peça para a IA adaptar.

**Modelo fechado:**
```
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=Relatorio-trabalho-final-K6.html K6_WEB_DASHBOARD_PERIOD=3s  k6 run test.js
``` 
**Modelo aberto:**
```
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=Relatorio-modelo-aberto-trabalho-final-K6.html K6_WEB_DASHBOARD_PERIOD=3s k6 run modelo_Aberto_Test.js
```

**Os dashboards gerados se encontram dentro da pasta Report**

---

## Conceitos Obrigatórios Implementados

### 1. Ramp-up e Ramp-down (`stages`)
- **Explicação:** Controla a variação gradual de usuários virtuais (VUs) ao longo do tempo, aumentando a carga progressivamente (*ramp-up*), mantendo platôs de estabilidade e reduzindo os VUs até zero ao final (*ramp-down*) para observar a recuperação da aplicação.
- **Onde foi aplicado:** `tests/test.js` — dentro de `options.scenarios.grupo_modelo_fechado`, na propriedade `stages` (`5s -> 10 VUs`, `5s -> 5 VUs`, `3s -> 15 VUs`, `15s -> 15 VUs`, `6s -> 0 VUs`).

### 2. Think Time (`sleep`)
- **Explicação:** Insere pausas intencionais entre as requisições de um mesmo usuário virtual para simular o tempo real de navegação e leitura humana, evitando rajadas irreais no modelo fechado. No modelo aberto não foi utilizado para não limitar a taxa de chegada.
- **Onde foi aplicado:** `tests/test.js` — na função `export default function (data)`, através de `sleep(5)` após `http.get` e `sleep(2)` após `cadastroDeProduto(data)`.

### 3. Checks
- **Explicação:** Realiza asserções funcionais nas respostas HTTP durante o teste de carga (como validação de status code) sem interromper a execução, contabilizando o percentual de sucesso e falha das respostas.
- **Onde foi aplicado:** `tests/test.js` e `tests/modelo_Aberto_Test.js` — nas funções `setup()` (validando status `200` no login) e `default(data)` (validando status `200` no `GET /products/1` e status `201` no `POST /products`).

### 4. Thresholds
- **Explicação:** Define critérios objetivos de aceitação (SLOs) para o teste de performance. Caso alguma métrica ultrapasse o limite estipulado, o K6 marca o teste como reprovado ao final da execução.
- **Onde foi aplicado:** `tests/test.js` e `tests/modelo_Aberto_Test.js` — no bloco `options.thresholds`, exigindo `http_req_duration: ['avg<=1000']` e `http_req_failed: ['rate<=0.01']`.

### 5. Geração Dinâmica de Dados Únicos
- **Explicação:** Gera valores inéditos a cada iteração para evitar conflitos de unicidade ou cache em cadastros, combinando dados sintéticos com identificadores exclusivos da execução em tempo real.
- **Onde foi aplicado:** `helpers/requests/postProducts.js` — na função `cadastroDeProduto(data)`, utilizando `faker.product.productName()`, `faker.payment.price()`, `faker.numbers.intRange()` concatenados com `${exec.vu.idInTest}_${exec.vu.iterationInScenario}_${Date.now()}`.  ### 6. Reaproveitamento de Dados entre Requests - **Explicação:** Captura um dado dinâmico retornado por uma requisição inicial (como um token JWT de autenticação) e o injeta nas requisições subsequentes que exigem autorização. - **Onde foi aplicado:** `tests/test.js` e `tests/modelo_Aberto_Test.js` (na função `setup()`, extraindo `efetuarLogin.json('token')` e passando via `data` para `default(data)`) e em `helpers/requests/postProducts.js` (enviando `Authorization: Bearer ${data}`).

### 7. Variáveis de Ambiente
- **Explicação:** Permite parametrizar configurações externas (como a URL do servidor alvo) em tempo de execução via linha de comando (`__ENV`), tornando os scripts portáveis entre ambientes sem alterar o código-fonte.
- **Onde foi aplicado:** `helpers/requests/postLogin.js`, `helpers/requests/postProducts.js`, `tests/test.js` e `tests/modelo_Aberto_Test.js` — na declaração `const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'`.

### 8. Leitura de Massa de Dados Externa (`SharedArray`)
- **Explicação:** Carrega um arquivo JSON externo em memória compartilhada entre todos os VUs apenas uma vez, otimizando o consumo de RAM e viabilizando testes orientados a dados (*Data-Driven Testing*).
- **Onde foi aplicado:** `fixtures/massaDeDados.json` (60 produtos e categorias) e `helpers/requests/postProducts.js` — instanciando `const informacoesDeProdutos = new SharedArray('Informacoes de produtos', ...)` e sorteando `description` e `categoryId`.

### 9. Uso da Função `setup`
- **Explicação:** Ciclo de vida do K6 executado uma única vez antes do início das iterações dos VUs, ideal para preparar pré-condições globais do teste (como autenticar e obter um token único compartilhado).
- **Onde foi aplicado:** `tests/test.js` e `tests/modelo_Aberto_Test.js` — no bloco `export function setup()`, que chama `realizarLogin("admin@ecommerce.local", "123456")` e retorna o token JWT.

### 10. Criação de Métricas Customizadas
- **Explicação:** Permite isolar e monitorar indicadores específicos por endpoint ou etapa (como duração total e tempo de espera no servidor), separando-os das métricas globais agregadas do K6.
- **Onde foi aplicado:** `tests/test.js` e `tests/modelo_Aberto_Test.js` — instanciando 4 objetos `new Trend(...)` (`Get_listar_produto`, `Get_listar_produto_waiting`, `Post_cadastrar_produto`, `Post_cadastrar_produto_waiting`) e alimentando-os com `.add(...)` na função `default`.

### 11. Aplicação de Carga com Modelo Fechado
- **Explicação:** Modelo em que a carga é controlada pela quantidade fixa ou variável de Usuários Virtuais (VUs) ativos; cada VU só inicia uma nova iteração após concluir a anterior e cumprir seu *think time*.
- **Onde foi aplicado:** `tests/test.js` — em `options.scenarios`, combinando o executor `ramping-vus` (`grupo_modelo_fechado`, até 15 VUs) e o executor `constant-vus` (`grupo_de_usuarios`, 10 VUs fixos por 50s).

### 12. Aplicação de Carga com Modelo Aberto
- **Explicação:** Modelo orientado a vazão (*throughput*), onde novas iterações são disparadas a uma taxa constante por segundo, independentemente de os VUs anteriores já terem recebido resposta da API.
- **Onde foi aplicado:** `tests/modelo_Aberto_Test.js` — em `options.scenarios.grupo_modelo_aberto`, utilizando o executor `constant-arrival-rate` com `rate: 10`, `timeUnit: '1s'`, `duration: '20s'` e `preAllocatedVUs: 5`.

### 13. Modularização de Testes
- **Explicação:** Organiza o projeto em camadas coesas (massa de dados, funções encapsuladas de requisição HTTP e arquivos de cenários), facilitando a manutenção, leitura e reutilização de código entre testes.
- **Onde foi aplicado:** Estrutura dividida em `fixtures/massaDeDados.json` (dados), `helpers/requests/postLogin.js` e `helpers/requests/postProducts.js` (requisições encapsuladas) e `tests/test.js` / `tests/modelo_Aberto_Test.js` (cenários).

---

## Resultados Principais das Execuções

**Documento com o nome "Trabalho Final– Desafio de Testes de Performance com K6" esta com as imagens das execuções e arquivo se encontra zipado e anexado no site da pós**

### 1. Execução — Modelo Fechado (`k6 run test.js`)
- **Duração total:** `56.2s` | **VUs máximos:** `25` (`10` em `grupo_de_usuarios` + até `15` em `grupo_modelo_fechado`)
- **Total de requisições (`http_reqs`):** `283` (`5.04 req/s`) | **Iterações completas:** `141` (`0` interrompidas)
- **Checks aprovados:** `100.00%` (`283 de 283`)
- **Taxa de erro (`http_req_failed`):** `0.00%` (`0 de 283`) — Threshold `rate<=0.01` aprovado
- **Latência global (`http_req_duration`):** média `4.69ms` | mediana `3.42ms` | p(90) `8.89ms` | p(95) `11.44ms` | máx `39.99ms`
- **Métricas Customizadas:**
  - `Get_listar_produto`: média `2.62ms` | p(95) `6.57ms` | máx `12.15ms`
  - `Post_cadastrar_produto`: média `6.53ms` | p(95) `13.90ms` | máx `19.30ms`

### 2. Execução — Modelo Aberto (`k6 run modelo_Aberto_Test.js`)
- **Duração total:** `20.0s` | **Taxa configurada:** `10.00 iterations/s` (`5` VUs pré-alocados)
- **Total de requisições (`http_reqs`):** `403` (`20.13 req/s`) | **Iterações completas:** `201` (`0` interrompidas)
- **Checks aprovados:** `100.00%` (`403 de 403`)
- **Taxa de erro (`http_req_failed`):** `0.00%` (`0 de 403`) — Threshold `rate<=0.01` aprovado
- **Latência global (`http_req_duration`):** média `2.85ms` | mediana `2.38ms` | p(90) `5.29ms` | p(95) `6.25ms` | máx `34.21ms`
- **Métricas Customizadas:**
  - `Get_listar_produto`: média `1.94ms` | p(95) `3.04ms` | máx `13.00ms`
  - `Post_cadastrar_produto`: média `3.77ms` | p(95) `6.69ms` | máx `34.21ms`

  