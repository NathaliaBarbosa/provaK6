//criar uma função para o endpoint
//ex: function realizarLogin (){ Aqui dentro a requisição com return} export default nomedafuncao
//configuração da function esta na aula 9 no tempo 1:50
//nome do arquivo: verboNome

import http from 'k6/http';
const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

function realizarLogin(user, senha) {
    return http.post(
        `${baseUrl}/auth/login`,
        //função nativa do javascript para converter um objeto para uma string
        JSON.stringify({
            email: user,
            password: senha
        }),
        {
            headers: {
                'Content-Type': 'application/json'
            }
        }
    );
}

export default realizarLogin;