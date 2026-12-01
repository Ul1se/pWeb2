const app=require('./app');const server=require('node:http').createServer(app);
// Sprint 4: ws se monta sobre el mismo servidor HTTP de Express.
require('./src/websocket/cartEvents').attach(server);server.listen(process.env.PORT||3000,()=>console.log('API Express y WebSocket iniciados'));
