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