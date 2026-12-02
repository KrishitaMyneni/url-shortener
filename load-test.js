import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    vus: 5,
    duration: '20s',
};

export default function () {
    const response = http.get('http://localhost:8080/myGitHub', {
        redirects: 0,
    });

    check(response, {
        'redirect returns 302': (r) => r.status === 302,
        'redirect has Location header': (r) => !!r.headers.Location,
    });

    sleep(1);
}