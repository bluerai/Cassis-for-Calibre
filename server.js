'use strict'

import express from 'express';
import https from 'https';
import morgan from 'morgan';
import os from 'os';
import fs from 'fs-extra';
import { join } from 'path';

import { verifyAction, loginAction, protect } from './auth/index.js';
import { appRouter } from './app/index.js';
import { apiRouter } from './api/index.js';
import { log } from './log.js';

const app = express();
const HTTP_PORT = parseInt(process.env.HTTP_PORT) || 80;
const HTTPS_PORT = parseInt(process.env.HTTPS_PORT) || 443;

app.set('view engine', 'pug');

app.use(express.static(import.meta.dirname + '/public'));

app.use(express.urlencoded({ extended: false }));

app.use(express.json());

app.use(morgan('short', {
  stream: {
    write: (message) => {
      (!message.includes(' /app/cover/')) && log.http(message.trim().replace('::ffff:', ''))
    }
  }
}));


// Öffentlich erreichbare Icons
app.get("/icon512.png", (req, res) => { res.sendFile(join(import.meta.dirname, "icon512.png")); });
app.get("/icon192.png", (req, res) => { res.sendFile(join(import.meta.dirname, "icon192.png")); });
app.get("/apple-touch-icon.png", (req, res) => { res.sendFile(join(import.meta.dirname, "apple-touch-icon.png")); });
app.get("/manifest.webmanifest", (req, res) => { res.sendFile(join(import.meta.dirname, "manifest.webmanifest")); });


app.get('/verify', verifyAction);

app.post('/login', loginAction);

app.use('/api', apiRouter);

app.use('/app', protect, appRouter);

app.get('/', (request, response) => response.redirect('/app'));

if (HTTPS_PORT >= 0) {
  const keyfile = join(process.env.CASSIS_CONFIG, process.env.CASSIS_KEYFILE);
  const certfile = join(process.env.CASSIS_CONFIG, process.env.CASSIS_CERTFILE);
  if (fs.existsSync(keyfile) && fs.existsSync(certfile)) {

    //key + Cert vorhanden, also https, 
    const options = {
      key: fs.readFileSync(keyfile),
      cert: fs.readFileSync(certfile),
    };
    https.createServer(options, app).listen(HTTPS_PORT, () => {
      log(`Https-Server is listening to https://${getLocalIp()}:${HTTPS_PORT}`)
    });
  }
}

if (HTTP_PORT >= 0) {
  app.listen(HTTP_PORT, () => {
    log(`Http-Server is listening to http://${getLocalIp()}:${HTTP_PORT}`)
  })
}

//==== Helper ================================================================

const getLocalIp = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1'; // Fallback auf localhost
};
