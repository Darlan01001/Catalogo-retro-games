import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rotasSaude from './routes/saude.js';
import rotasJogos from './routes/jogos.js';
import { naoEncontrado, tratarErros } from './middlewares/erros.js';

const app = express();
const PORTA = process.env.PORTA ?? 3000;

app.use(cors({ origin: process.env.ORIGEM_FRONTEND }));
app.use(express.json());

app.use('/saude', rotasSaude);
app.use('/jogos', rotasJogos);

app.use(naoEncontrado);
app.use(tratarErros);

app.listen(PORTA, () => console.log(`API rodando em http://localhost:${PORTA}`));
