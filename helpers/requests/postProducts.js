import http from 'k6/http';
import faker from 'k6/x/faker';
import exec from 'k6/execution';
import { SharedArray } from 'k6/data';
const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

const informacoesDeProdutos = new SharedArray('Informacoes de produtos', function () {
    return JSON.parse(open('../../fixtures/massaDeDados.json'));
});

function cadastroDeProduto(data) {

    const desProdutos = informacoesDeProdutos[Math.floor(Math.random() * informacoesDeProdutos.length)].description;
    const catProdutos = informacoesDeProdutos[Math.floor(Math.random() * informacoesDeProdutos.length)].categoryId;

    return http.post(
        `${baseUrl}/products`,
        //função nativa do javascript para converter um objeto para uma string
        JSON.stringify({
            name: `${faker.product.productName()}_${exec.vu.idInTest}_${exec.vu.iterationInScenario}_${Date.now()}`,
            description: `${desProdutos}_${exec.vu.idInTest}_${exec.vu.iterationInScenario}_${Date.now()}`,
            categoryId: catProdutos,
            price: faker.payment.price(0, 1000),
            stock: faker.numbers.intRange(1, 200)
        }),
        {
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${data}`
            }
        }
    );
}

export default cadastroDeProduto;