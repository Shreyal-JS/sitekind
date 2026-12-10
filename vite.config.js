import {defineConfig} from 'vite';
import {reviewHeaders,previewCSP} from './server/review-security.mjs';
const proxy={'/api':{target:'http://127.0.0.1:8787',changeOrigin:true}};
export default defineConfig({server:{host:'127.0.0.1',proxy,headers:reviewHeaders},preview:{host:'127.0.0.1',proxy,headers:{...reviewHeaders,'Content-Security-Policy':previewCSP}}});
