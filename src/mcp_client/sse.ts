import express, { Request, Response } from 'express';
const app = express();

app.get('/', (_req: Request, res: Response) => {
  res.send('Hello');
});
app.get('/stream', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  send(res);
});

function send(res: Response) {
  res.write('data: ' + 'hello!\n\n');

  setTimeout(() => {
    send(res);
  }, 1000);
}

app.listen(3000);
console.log('Listening to 3000');
