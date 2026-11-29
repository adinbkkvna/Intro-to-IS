const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);               
app.use(helmet());                      
app.use(express.json({ limit: '10kb' })); 
app.use(cookieParser());

app.use('/api', (req, res, next) => {
  const hasBody = Number(req.headers['content-length'] || 0) > 0 || req.headers['transfer-encoding'];
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) && hasBody) {
    if (!req.is('application/json')) return res.status(415).json({ error: 'Send JSON' });
  }
  next();
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/me', require('./routes/me'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api', require('./routes/booking'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));


app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

module.exports = app;
